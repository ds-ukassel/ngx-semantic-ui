import {Directive, ElementRef, HostListener, inject, output, Renderer2} from '@angular/core';

@Directive({
    selector: "input[suiSelectSearch]",
    host: {
        "[class.search]": "true",
        "[attr.autocomplete]": "'off'"
    }
})
export class SuiSelectSearch {
    private _renderer = inject(Renderer2);
    private _element = inject(ElementRef);

    // eslint-disable-next-line @angular-eslint/no-output-on-prefix -- Keep the public output property name.
    public readonly onQueryUpdated = output<string>();
    // eslint-disable-next-line @angular-eslint/no-output-on-prefix -- Keep the public output property name.
    public readonly onQueryKeyDown = output<KeyboardEvent>();

    public set query(query:string) {
        this._renderer.setProperty(this._element.nativeElement, "value", query);
    }

    @HostListener("input", ["$event"])
    protected _updateQuery($event: InputEvent) {
      this.updateQuery($event.target && 'value' in $event.target && typeof $event.target.value === 'string' ? $event.target.value : '');
    }

    public updateQuery(query:string):void {
        this.onQueryUpdated.emit(query);
    }

    @HostListener("keydown", ["$event"])
    public onKeyDown(e:KeyboardEvent):void {
        this.onQueryKeyDown.emit(e);
    }

    public focus():void {
        // Slightly delay to support in menu search.
        this._element.nativeElement.focus();
        setTimeout(() => this._element.nativeElement.focus());
    }
}
