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

    // Keep the existing event names while using idiomatic signal output property names.
    // eslint-disable-next-line @angular-eslint/no-output-rename, @angular-eslint/no-output-on-prefix
    public readonly queryUpdated = output<string>({alias: "onQueryUpdated"});
    /** @deprecated Use queryUpdated. */
    public get onQueryUpdated() {
        return this.queryUpdated;
    }

    // eslint-disable-next-line @angular-eslint/no-output-rename, @angular-eslint/no-output-on-prefix
    public readonly queryKeyDown = output<KeyboardEvent>({alias: "onQueryKeyDown"});
    /** @deprecated Use queryKeyDown. */
    public get onQueryKeyDown() {
        return this.queryKeyDown;
    }

    public set query(query:string) {
        this._renderer.setProperty(this._element.nativeElement, "value", query);
    }

    @HostListener("input", ["$event"])
    protected _updateQuery($event: InputEvent) {
      this.updateQuery($event.target && 'value' in $event.target && typeof $event.target.value === 'string' ? $event.target.value : '');
    }

    public updateQuery(query:string):void {
        this.queryUpdated.emit(query);
    }

    @HostListener("keydown", ["$event"])
    public onKeyDown(e:KeyboardEvent):void {
        this.queryKeyDown.emit(e);
    }

    public focus():void {
        // Slightly delay to support in menu search.
        this._element.nativeElement.focus();
        setTimeout(() => this._element.nativeElement.focus());
    }
}
