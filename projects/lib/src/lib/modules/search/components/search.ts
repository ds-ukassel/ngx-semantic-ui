import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  effect,
  HostListener,
  inject,
  input,
  OnDestroy,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ISearchLocaleValues, RecursivePartial, SuiLocalizationService} from '../../../behaviors/localization/internal';
import {IFocusEvent, ITemplateRefContext, Util} from '../../../misc/util/internal';
import {SuiDropdownMenu as SuiDropdownMenu_1, SuiDropdownMenuItem} from '../../dropdown/directives/dropdown-menu';
import {DropdownService, SuiDropdownMenu} from '../../dropdown/internal';
import {FilterFn, LookupFn} from '../helpers/lookup-fn';
import {SearchService} from '../services/search.service';
import {SuiSearchResult} from './search-result';

export interface IResultContext<T> extends ITemplateRefContext<T> {
    query:string;
}

@Component({
    selector: "sui-search",
    host: {
        // Applying these classes to the host also supports searches inside menus.
        "class": "ui search",
        "[attr.tabindex]": "0",
        "[class.active]": "isActive()",
        "[class.loading]": "isSearching()"
    },
    template: `
<div class="ui input" [class.icon]="hasIcon()">
  <input class="prompt" type="text" [attr.placeholder]="placeholderText()" autocomplete="off"
    [ngModel]="query()" (ngModelChange)="updateQuery($event)">
  @if (hasIcon()) {
    <i class="search icon"></i>
  }
</div>
<div class="results"
  suiDropdownMenu
  [attr.aria-busy]="isSearching()"
  [menuTransition]="transition()"
  [menuTransitionDuration]="transitionDuration()"
  menuSelectedItemClass="active">

  @for (result of results(); track result) {
    <sui-search-result
      class="item"
      [value]="result"
      [query]="query()"
      [formatter]="formattedResult()"
      [template]="resultTemplate()"
    (click)="select(result)"></sui-search-result>
  }

  @if (!results().length) {
    <div class="message empty">
      <div class="header">{{ localeValues().noResults.header }}</div>
      <div class="description">{{ localeValues().noResults.message }}</div>
    </div>
  }
</div>
`,
    styles: [`
/* Ensures results div has margin. */
:host {
    display: inline-block;
    outline: 0;
}

/* Fixes positioning when results are pushed above the search. */
.results {
    margin-bottom: .5em;
}
`],
    imports: [FormsModule, SuiDropdownMenu_1, SuiSearchResult, SuiDropdownMenuItem]
})
export class SuiSearch<T> implements AfterViewInit, OnDestroy {
    private readonly _element = inject(ElementRef);
    private readonly _localizationService = inject(SuiLocalizationService);

    public dropdownService = new DropdownService();
    public searchService = new SearchService<T, T>();

    public readonly query = this.searchService.query.asReadonly();

    public readonly hasClasses = true;

    public readonly tabindex = 0;

    protected readonly _menu = viewChild.required(SuiDropdownMenu);

    private readonly _isOpen = signal(false);

    public readonly isActive = this._isOpen.asReadonly();

    // Sets whether the search element has a visible search icon.
    public readonly hasIcon = input(true);

    // Sets whether the query is reset when the options change.
    public readonly resetQueryOnChange = input(true);

    // Sets whether results can be displayed with an empty query.
    public readonly allowEmptyQuery = input(false);

    // Gets and sets the placeholder text displayed inside the text input.
    public readonly placeholder = input<string | undefined>();

    public readonly localeOverrides = input<RecursivePartial<ISearchLocaleValues>>({});

    private readonly _localeValues = signal<ISearchLocaleValues>(this._localizationService.get().search);

    public readonly localeValues = computed(() =>
        this._localizationService.override<"search">(this._localeValues(), this.localeOverrides()));

    public readonly placeholderText = computed(() =>
        this.placeholder() || this.localeValues().placeholder);

    public readonly options = input<T[] | undefined>();

    public readonly optionsFilter = input<FilterFn<T> | undefined>();

    public readonly optionsLookup = input<LookupFn<T> | undefined>();

    public readonly optionsField = input<string | undefined>();

    public readonly resultFormatter = input<((result:T, query:string) => string) | undefined>();

    public readonly formattedResult = computed(() => {
        const formatter = this.resultFormatter();
        if (formatter) {
            return formatter;
        }
        return this.searchService.optionsLookup()
            ? (result:T) => this.readValue(result)
            : (result:T, query:string) => this.searchService.highlightMatches(this.readValue(result), query);
    });

    public readonly resultTemplate = input<TemplateRef<IResultContext<T>> | undefined>();

    public readonly retainSelectedResult = input(true);

    public readonly searchDelay = input(200);

    public readonly isSearching = computed(() => this.searchService.isSearching());

    public readonly maxResults = input(7);

    public readonly results = computed(() =>
        this.searchService.results().slice(0, this.maxResults()));

    // Stores the selected result when retainSelectedResult is enabled.
    public readonly selectedResult = signal<T | undefined>(undefined);

    // Emits whenever a new result is selected.
    // Keep the public property name while exposing the existing `resultSelected` event.
    // eslint-disable-next-line @angular-eslint/no-output-rename, @angular-eslint/no-output-on-prefix
    public readonly onResultSelected = output<T>({alias: "resultSelected"});

    public readonly transition = input("scale");

    public readonly transitionDuration = input(200);

    private readonly _subscriptions:{unsubscribe():void}[];

    constructor() {
        this._subscriptions = [
            this.dropdownService.isOpenChange.subscribe(isOpen => this._isOpen.set(isOpen)),
            this._localizationService.onLanguageUpdate.subscribe(() =>
                this._localeValues.set(this._localizationService.get().search))
        ];

        effect(() => this.searchService.resetQueryOnChange = this.resetQueryOnChange());
        effect(() => this.searchService.allowEmptyQuery = this.allowEmptyQuery());
        effect(() => this.searchService.searchDelay = this.searchDelay());

        effect(() => {
            const options = this.options();
            untracked(() => {
                if (options) {
                    this.searchService.setOptions(options);
                }
            });
        });
        effect(() => {
            const filter = this.optionsFilter();
            untracked(() => {
                if (filter) {
                    this.searchService.optionsFilter = filter;
                }
            });
        });
        effect(() => {
            const lookup = this.optionsLookup();
            untracked(() => {
                if (lookup !== this.searchService.optionsLookup()) {
                    this.searchService.setOptionsLookup(lookup);
                }
            });
        });
        effect(() => {
            const field = this.optionsField();
            untracked(() => this.searchService.setOptionsField(field));
        });
    }

    public ngAfterViewInit():void {
        this._menu().service = this.dropdownService;
    }

    public ngOnDestroy():void {
        this._subscriptions.forEach(subscription => subscription.unsubscribe());
    }

    public updateQuery(query:string):void {
        this.selectedResult.set(undefined);
        // Delay the lookup to avoid searching on every keystroke.
        this.searchService.updateQueryDelayed(query, () =>
            this.dropdownService.setOpenState(
                this.searchService.query().length > 0 || this.allowEmptyQuery()));
    }

    // Emits the selected result and optionally keeps it in the search field.
    public select(result:T):void {
        this.onResultSelected.emit(result);
        this.dropdownService.setOpenState(false);

        if (this.retainSelectedResult()) {
            this.selectedResult.set(result);
            this.searchService.updateQuery(this.readValue(result));
        } else {
            this.searchService.updateQuery("");
        }
    }

    @HostListener("focusin")
    public onFocusIn():void {
        if (!this.dropdownService.isAnimating) {
            this.open();
        }
    }

    private open():void {
        // Avoid opening an empty results menu unless empty-query results are enabled.
        if (this.searchService.query().length > 0 || this.allowEmptyQuery()) {
            this.dropdownService.setOpenState(true);
        }
    }

    // Clicking the input wrapper also reopens results after the field is already focused.
    @HostListener("click", ["$event"])
    public onClick(event:MouseEvent):void {
        if ((event.target as Element).closest(".ui.input")) {
            this.open();
        }
    }

    @HostListener("focusout", ["$event"])
    public onFocusOut(event:IFocusEvent):void {
        if (!this._element.nativeElement.contains(event.relatedTarget)) {
            this.dropdownService.setOpenState(false);
        }
    }

    public readValue(object:T):string {
        return Util.Object.readValue<T, string>(object, this.searchService.optionsField());
    }
}
