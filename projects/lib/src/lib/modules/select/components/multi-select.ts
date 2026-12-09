import {
  Component,
  computed,
  Directive,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  CustomValueAccessor,
  customValueAccessorFactory,
  ICustomValueAccessorHost,
  KeyCode,
} from '../../../misc/util/internal';
import {SuiDropdownMenu} from '../../dropdown/directives/dropdown-menu';
import {SuiSelectBase} from '../classes/select-base';
import {SuiSelectSearch} from '../directives/select-search';
import {SuiMultiSelectLabel} from './multi-select-label';
import {SuiSelectOption} from './select-option';

@Component({
  selector: "sui-multi-select",
  templateUrl: './multi-select.html',
  host: {"[class.multiple]": "true"},
  styles: [`
:host input.search {
    width: 12em !important;
}
`],
  imports: [SuiMultiSelectLabel, SuiSelectSearch, SuiDropdownMenu],
})
export class SuiMultiSelect<T, U> extends SuiSelectBase<T, U> implements ICustomValueAccessorHost<U[]> {
    public readonly selectedOptions = signal<T[]>([]);

    // Values written by ngModel before the matching options are available.
    private _writtenOptions?:U[];

    public readonly selectedOptionsChange = output<U[]>();

    public override readonly filteredOptions = computed(() => {
        if (this.maxSelectedReached()) {
            return [];
        }

        const searchResults = this.searchService.results();
        // Selected options are not shown again while labels are visible.
        return this.hasLabels()
            ? searchResults.filter(result => !this.selectedOptions().includes(result))
            : searchResults;
    });

    public override readonly availableOptions = this.filteredOptions;

    public readonly hasLabels = input(true);

    public readonly placeholder = input<string | undefined>();

    public readonly placeholderText = computed(() =>
        this.placeholder() || this.localeValues().multi.placeholder);

    public readonly maxSelected = input<number | undefined>();

    public readonly maxSelectedReached = computed(() =>
        this.maxSelected() !== undefined && this.selectedOptions().length === this.maxSelected());

    public readonly maxSelectedMessage = computed(() =>
        this._localizationService.interpolate(
            this.localeValues().multi.maxSelectedMessage,
            [["max", this.maxSelected()!.toString()]]));

    public readonly selectedMessage = computed(() =>
        this._localizationService.interpolate(
            this.localeValues().multi.selectedMessage,
            [["count", this.selectedOptions().length.toString()]]));

    protected override optionsUpdateHook():void {
        if (!this._writtenOptions && this.selectedOptions().length > 0) {
            this.writeValue(this.selectedOptions().map(option => this.valueGetter(option)));
        }

        if (this._writtenOptions && this.searchService.options().length > 0) {
            this.selectedOptions.set(this._writtenOptions
                .map(value => this.findOption(this.searchService.options(), value)!)
                .filter(value => value != undefined));

            if (this.selectedOptions().length === this._writtenOptions.length) {
                this._writtenOptions = undefined;
            }
        }
    }

    protected override initialiseRenderedOption(option:SuiSelectOption<T>):void {
        super.initialiseRenderedOption(option);
        option.isActive.set(!this.hasLabels() && this.selectedOptions().includes(option.value()));
    }

    public selectOption(option:T):void {
        if (this.selectedOptions().includes(option)) {
            this.deselectOption(option);
            return;
        }
        this.selectedOptions.update(options => [...options, option]);
        this.selectedOptionsChange.emit(this.selectedOptions().map(selected => this.valueGetter(selected)));

        this.resetQuery(false);
        // Keep keyboard selection in the search field.
        this.focus();

        if (!this.hasLabels()) {
            this.onAvailableOptionsRendered(this._renderedOptions());
        }
    }

    public writeValue(values:U[]):void {
        if (values instanceof Array) {
            if (this.searchService.options().length > 0) {
                this.selectedOptions.set(values
                    .map(value => this.findOption(this.searchService.options(), value)!)
                    .filter(value => value != undefined));
            }
            if (values.length > 0 && this.selectedOptions().length === 0) {
                if (this.valueField() && this.searchService.hasItemLookup()) {
                    this.searchService
                        .initialLookup(values)
                        .then(items => this.selectedOptions.set(items));
                } else {
                    this._writtenOptions = values;
                }
            }
            if (values.length === 0) {
                this.selectedOptions.set([]);
            }
        } else {
            this.selectedOptions.set([]);
        }
    }

    public deselectOption(option:T):void {
        this.selectedOptions.update(options => options.filter(selected => selected !== option));
        this.selectedOptionsChange.emit(this.selectedOptions().map(selected => this.valueGetter(selected)));

        // Return focus to the search field after removing a label.
        this.focus();

        if (!this.hasLabels()) {
            this.onAvailableOptionsRendered(this._renderedOptions());
        }
    }

    public override onQueryInputKeydown(event:KeyboardEvent):void {
        if (event.keyCode === KeyCode.Backspace && this.query() === "" && this.selectedOptions().length > 0) {
            this.deselectOption(this.selectedOptions()[this.selectedOptions().length - 1]);
        }
    }
}

@Directive({
    selector: "sui-multi-select",
    host: {
        "(selectedOptionsChange)": "onChange($any($event))",
        "(touched)": "onTouched()"
    },
    providers: [customValueAccessorFactory(SuiMultiSelectValueAccessor)]
})
export class SuiMultiSelectValueAccessor<T, U> extends CustomValueAccessor<U[], SuiMultiSelect<T, U>> {
    constructor() {
        const host = inject<SuiMultiSelect<T, U>>(SuiMultiSelect);
        super(host);
    }
}
