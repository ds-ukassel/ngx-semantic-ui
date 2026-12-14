import {Component, provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {beforeEach, describe, expect, it} from 'vitest';
import {SuiSearchResult} from './search-result';

@Component({
    imports: [SuiSearchResult],
    template: `
<ng-template #result let-value let-query="query">{{ value.name }}:{{ query }}</ng-template>
<sui-search-result [value]="value()" [query]="query()" [formatter]="formatter" [template]="result"></sui-search-result>
`
})
class SearchResultHost {
    public value = signal({name: "One"});
    public query = signal("first");
    public formatter = (value: {name: string}, query: string) => `${value.name}:${query}`;
}

describe("Search result template", () => {
    let fixture:ComponentFixture<SearchResultHost>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideZonelessChangeDetection()]
        });
        fixture = TestBed.createComponent(SearchResultHost);
    });

    it("should update the template context when its value or query changes", () => {
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain("One:first");

        fixture.componentInstance.value.set({name: "Two"});
        fixture.componentInstance.query.set("second");
        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain("Two:second");
    });
});
