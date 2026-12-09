import {
  Component,
  effect,
  inject,
  input,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import {SuiComponentFactory} from '../../../misc/util/internal';
import type {IResultContext} from './search';

@Component({
    selector: "sui-search-result",
    template: `
<span #templateSibling></span>
@if (!template()) {
  <span [innerHTML]="formatter()(value(), query())"></span>
}
`,
    host: {"[class.result]": "true"}
})
export class SuiSearchResult<T> {
    private readonly componentFactory = inject(SuiComponentFactory);

    public readonly value = input.required<T>();

    public readonly query = input.required<string>();

    public readonly formatter = input.required<(obj:T, query:string) => string>();

    public readonly template = input<TemplateRef<IResultContext<T>> | undefined>();

    public readonly templateSibling = viewChild.required("templateSibling", { read: ViewContainerRef });

    private readonly _templateEffect = effect(() => {
        const template = this.template();
        if (template) {
            const viewContainer = this.templateSibling();
            viewContainer.clear();
            this.componentFactory.createView(viewContainer, template, {
                $implicit: this.value(),
                query: this.query()
            });
        }
    });
}
