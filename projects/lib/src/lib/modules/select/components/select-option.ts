import {
  Component,
  computed,
  HostListener,
  input,
  output,
  signal,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import {HandledEvent} from '../../../misc/util/internal';
import {SuiDropdownMenuItem} from '../../dropdown/internal';

// Inherit menu item behavior for keyboard navigation.
@Component({
  selector: "sui-select-option",
  templateUrl: './select-option.html',
  host: {
    "class": "item",
    "[class.active]": "isActive()"
  }
})
export class SuiSelectOption<T> extends SuiDropdownMenuItem {
    public readonly value = input.required<T>();

    // eslint-disable-next-line @angular-eslint/no-output-on-prefix -- Keep the public output property name.
    public readonly onSelected = output<T>();

    public readonly isActive = signal(false);

    // Render empty text until the parent provides the configured formatter.
    public readonly formatter = signal<(obj:T) => string>(() => "");

    public readonly usesTemplate = signal(false);

    public readonly renderedText = computed(() =>
        this.usesTemplate() ? "" : this.formatter()(this.value()));

    public readonly templateSibling = viewChild.required("templateSibling", { read: ViewContainerRef });

    @HostListener("click", ["$event"])
    public onClick(e:HandledEvent):void {
        e.eventHandled = true;
        // Let the menu finish its event handling before emitting selection.
        setTimeout(() => this.onSelected.emit(this.value()));
    }
}
