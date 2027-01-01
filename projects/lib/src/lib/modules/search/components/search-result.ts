import {
  Component,
  input,
  TemplateRef,
} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import type {IResultContext} from './search';

@Component({
    selector: "sui-search-result",
    template: `
<ng-container [ngTemplateOutlet]="template()"
  [ngTemplateOutletContext]="{ $implicit: value(), query: query() }"></ng-container>
@if (!template()) {
  <span [innerHTML]="formatter()(value(), query())"></span>
}
`,
    imports: [NgTemplateOutlet],
    host: {"[class.result]": "true"}
})
export class SuiSearchResult<T> {
    public readonly value = input.required<T>();

    public readonly query = input.required<string>();

    public readonly formatter = input.required<(obj:T, query:string) => string>();

    public readonly template = input<TemplateRef<IResultContext<T>> | undefined>();
}
