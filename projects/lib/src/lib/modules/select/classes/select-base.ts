import {
  AfterViewInit,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  Directive,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ISelectLocaleValues, RecursivePartial, SuiLocalizationService} from '../../../behaviors/localization/internal';
import {HandledEvent, IFocusEvent, ITemplateRefContext, KeyCode, Util} from '../../../misc/util/internal';
import {DropdownService, SuiDropdownMenu} from '../../dropdown/internal';
import {FilterFn, LookupFn, SearchService} from '../../search/internal';
import {SuiSelectOption} from '../components/select-option';
import {SuiSelectSearch} from '../directives/select-search';

export interface IOptionContext<T> extends ITemplateRefContext<T> {
    query?:string;
}

// T is the option type; U is the value type bound through ngModel.
@Directive({
    host: {
        // Applying these classes to the host also supports selects inside menus.
        "class": "ui dropdown",
        "[class.active]": "isActive()",
        "[class.visible]": "isVisible()",
        "[class.search]": "hasSearchClass()",
        "[class.loading]": "isSearching()",
        "[attr.tabindex]": "tabIndexValue()",
        "[class.disabled]": "isDisabled()"
    }
})
export abstract class SuiSelectBase<T, U> implements AfterViewInit, OnDestroy {
    private _element = inject(ElementRef);
    private _destroyRef = inject(DestroyRef);
    protected _localizationService = inject(SuiLocalizationService);

    public dropdownService:DropdownService;
    public searchService:SearchService<T, U>;

    public readonly hasClasses = true;

    protected _menu = viewChild(SuiDropdownMenu);

    // Keep track of rendered options, including ones produced by structural directives.
    protected _renderedOptions = contentChildren(SuiSelectOption, { descendants: true });

    private _renderedSubscriptions:{unsubscribe():void}[];

    private readonly _isOpen = signal(false);

    public readonly isActive = this._isOpen.asReadonly();

    public readonly isVisible = computed(() => this._menu()?.isVisible() ?? false);

    public readonly isSearchable = input(false);

    public readonly isSearchExternal = computed(() => !!this._manualSearch());

    public readonly hasSearchClass = computed(() =>
        this.isSearchable() || this.isSearchExternal());

    public readonly isSearching = computed(() => this.searchService.isSearching());

    protected _internalSearch = viewChild(SuiSelectSearch);

    protected _manualSearch = contentChild(SuiSelectSearch);

    public readonly searchInput = computed(() => this._manualSearch() || this._internalSearch());

    public readonly tabindex = input<number | undefined>();

    public readonly tabIndexValue = computed(() => {
        if (this.isDisabled()) {
            // Disabled selects must not be reachable by keyboard.
            return -1;
        }
        if (this.isActive() && this.isSearchExternal()) {
            // Focus is already managed by the search input outside the select.
            return -1;
        }
        if (this.tabindex() != undefined) {
            // Respect a caller-supplied tabindex.
            return this.tabindex()!;
        }
        if (this.hasSearchClass()) {
            // Searchable selects focus their input instead of the host.
            return -1;
        }
        return 0;
    });

    public readonly isDisabled = input(false, {transform: booleanAttribute});

    public readonly options = input<T[] | undefined>();

    public readonly optionsFilter = input<FilterFn<T> | undefined>();

    public readonly optionsLookup = input<LookupFn<T, U> | undefined>();

    public readonly filteredOptions = computed(() => this.searchService.results());

    // Deprecated
    public readonly availableOptions = this.filteredOptions;

    public readonly query = computed(() =>
        this.hasSearchClass() ? this.searchService.query() : undefined);

    public readonly labelField = input<string | undefined>();

    public labelGetter(obj:T):string {
        const label = Util.Object.readValue<T, string>(obj, this.labelField());
        return label != undefined ? label.toString() : "";
    }

    public readonly valueField = input<string | undefined>();

    public valueGetter(obj:T):U {
        return Util.Object.readValue<T, U>(obj, this.valueField());
    }

    public readonly optionTemplate = input<TemplateRef<IOptionContext<T>> | undefined>();

    public readonly optionFormatter = input<((option:T, query?:string) => string) | undefined>();

    public readonly configuredFormatter = computed(() => {
        const formatter = this.optionFormatter();
        if (formatter) {
            return (option:T) => formatter(option, this.hasSearchClass() ? this.query() : undefined);
        }
        if (this.searchService.optionsLookup()) {
            return (option:T) => this.labelGetter(option);
        }
        return (option:T) => this.searchService.highlightMatches(this.labelGetter(option), this.query() || "");
    });

    public readonly localeOverrides = input<RecursivePartial<ISelectLocaleValues>>({});

    private readonly _localeValues = signal<ISelectLocaleValues>(this._localizationService.get().select);

    public readonly localeValues = computed(() =>
        this._localizationService.override<"select">(this._localeValues(), this.localeOverrides()));

    public readonly icon = input("dropdown");

    public readonly transition = input("slide down");

    public readonly transitionDuration = input(200);

    // Keep the public property name while exposing the existing `touched` event.
    // eslint-disable-next-line @angular-eslint/no-output-rename, @angular-eslint/no-output-on-prefix
    public readonly onTouched = output<void>({alias: "touched"});

    constructor() {
        this.dropdownService = new DropdownService();
        // Empty queries return all options.
        this.searchService = new SearchService<T, U>(true);
        this._renderedSubscriptions = [];

        this.dropdownService.isOpenChange.pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe(isOpen => this._isOpen.set(isOpen));
        this._localizationService.onLanguageUpdate.pipe(takeUntilDestroyed(this._destroyRef))
            .subscribe(() => this.onLocaleUpdate());

        effect(() => {
            const options = this.options();
            const filter = this.optionsFilter();
            const lookup = this.optionsLookup();

            untracked(() => {
                let changed = false;

                if (options) {
                    this.searchService.setOptions(options);
                    changed = true;
                }
                if (filter) {
                    this.searchService.optionsFilter = filter;
                    changed = true;
                }
                if (lookup !== this.searchService.optionsLookup()) {
                    this.searchService.setOptionsLookup(lookup);
                    changed = true;
                }
                if (changed) {
                    this.optionsUpdateHook();
                }
            });
        });

        effect(() => {
            const labelField = this.labelField();
            untracked(() => {
                if (labelField !== this.searchService.optionsField()) {
                    this.searchService.setOptionsField(labelField);
                }
            });
        });

        effect(() => this.dropdownService.setDisabledState(this.isDisabled()));

        effect(() => {
            const options = this._renderedOptions();
            untracked(() => this.onAvailableOptionsRendered(options));
        });
    }

    public ngAfterViewInit():void {
        const menu = this._menu();
        if (menu) {
            menu.service = this.dropdownService;
            // SuiDropdownMenu's content query misses options rendered dynamically by the consumer.
            menu.setItems(this._renderedOptions());
            menu.parentElement = this._element;
        }

        const searchInput = this.searchInput();
        if (searchInput) {
            const queryUpdated = searchInput.queryUpdated.subscribe(query => this.setQuery(query));
            const queryKeyDown = searchInput.queryKeyDown.subscribe(event => this.onQueryInputKeydown(event));
            this._destroyRef.onDestroy(() => {
                queryUpdated.unsubscribe();
                queryKeyDown.unsubscribe();
            });
        }
    }

    private onLocaleUpdate():void {
        this._localeValues.set(this._localizationService.get().select);
    }

    protected optionsUpdateHook():void {}

    protected queryUpdateHook():void {}

    protected updateQuery(query:string):void {
        this.searchService.updateQuery(query, () =>
            // Typed queries keep the dropdown open after the results arrive.
            this.dropdownService.setOpenState(true));
    }

    protected resetQuery(delayed = true):void {
        if (delayed) {
            // Wait for the close transition so results do not flash as the menu closes.
            this.searchService.searchDelay = this._menu()?.menuTransitionDuration ?? 200;
            this.searchService.updateQueryDelayed("");
        } else {
            this.searchService.updateQuery("");
        }

        this.searchInput()?.updateQuery("");
    }

    public setQuery(query:string):void {
        this.queryUpdateHook();
        this.updateQuery(query);
        this._renderedOptions().forEach(option => this.initialiseRenderedOption(option));
        this.searchInput()?.updateQuery(query);
    }

    protected onAvailableOptionsRendered(options:readonly SuiSelectOption<T>[]):void {
        // Clear old subscriptions to avoid retaining options removed from large lists.
        this._renderedSubscriptions.forEach(subscription => subscription.unsubscribe());
        this._renderedSubscriptions = [];

        this._menu()?.setItems(options);

        options.forEach(option => {
            this.initialiseRenderedOption(option);
            this._renderedSubscriptions.push(
                option.onSelected.subscribe(() => this.selectOption(option.value()))
            );
        });

        if (this.searchService.options().length === 0 && !this.searchService.optionsLookup()) {
            // If no options input was provided, use the rendered options as the local list.
            this.searchService.setOptions(options.map(option => option.value()));
        }
    }

    protected initialiseRenderedOption(option:SuiSelectOption<T>):void {
        option.usesTemplate.set(!!this.optionTemplate());
        option.formatter.set(this.configuredFormatter());

        if (option.usesTemplate()) {
            this.drawTemplate(option.templateSibling(), option.value());
        }
    }

    public abstract selectOption(option:T):void;

    protected findOption(options:T[], value:U):T | undefined {
        return options.find(option => value === this.valueGetter(option));
    }

    public onCaretClick(e:HandledEvent):void {
        if (!e.eventHandled) {
            e.eventHandled = true;

            if (!this.dropdownService.isAnimating) {
                this.dropdownService.setOpenState(!this.dropdownService.isOpen);
                this.focus();
            }
        }
    }

    public onCaretKeydown(e:Event):void {
        e.preventDefault();
        e.stopPropagation();

        if (!this.dropdownService.isAnimating) {
            this.dropdownService.setOpenState(!this.dropdownService.isOpen);
            this.focus();
        }
    }

    @HostListener("click", ["$event"])
    public onClick(e:HandledEvent):void {
        if (!e.eventHandled && !this.dropdownService.isAnimating) {
            e.eventHandled = true;
            // Searchable selects stay open; other selects toggle.
            this.dropdownService.setOpenState(this.hasSearchClass() || !this.dropdownService.isOpen);
            // Move focus to the search input when it is available.
            this.focus();
        }
    }

    @HostListener("focusin")
    public onFocusIn():void {
        if (!this.dropdownService.isOpen && !this.dropdownService.isAnimating) {
            this.dropdownService.setOpenState(true);
            this.focus();
        }
    }

    @HostListener("focusout", ["$event"])
    public onFocusOut(e:IFocusEvent):void {
        if (!this._element.nativeElement.contains(e.relatedTarget)) {
            this.dropdownService.setOpenState(false);
            this.onTouched.emit();
        }
    }

    @HostListener("keypress", ["$event"])
    public onKeyPress(e:KeyboardEvent):void {
        if (e.keyCode === KeyCode.Enter) {
            // Enable opening the select with the keyboard alone.
            // Use click directly because Renderer2 has no invokeElementMethod.
            this._element.nativeElement.click();
        }
    }

    @HostListener("keydown", ["$event"])
    public onKeyDown(e:KeyboardEvent):void {
        if (!this.dropdownService.isOpen && e.keyCode === KeyCode.Down) {
            // Enable opening the select with the keyboard alone.
            // Use click directly because Renderer2 has no invokeElementMethod.
            this._element.nativeElement.click();
            e.preventDefault();
        }
    }

    public onQueryInputKeydown(_event:KeyboardEvent):void {}

    protected focus():void {
        if (this.hasSearchClass()) {
            // Focus the search input only when the select is searchable.
            // Renderer2 has no method for focusing an element.
            this.searchInput()?.focus();
        } else {
            this._element.nativeElement.focus();
        }
    }

    protected drawTemplate(siblingRef:ViewContainerRef, value:T):void {
        siblingRef.clear();
        // $implicit keeps the standard <ng-template let-option> syntax available.
        siblingRef.createEmbeddedView(this.optionTemplate()!, {
            $implicit: value,
            query: this.query()
        });
    }

    public ngOnDestroy():void {
        this._renderedSubscriptions.forEach(subscription => subscription.unsubscribe());
    }
}
