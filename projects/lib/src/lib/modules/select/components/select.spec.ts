import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {beforeEach, describe, expect, it} from 'vitest';
import {SuiSelectModule} from '../select.module';
import {SuiMultiSelect} from './multi-select';
import {SuiSelect} from './select';

interface IOption {
    id:number;
    name:string;
}

describe("Select", () => {
    let fixture:ComponentFixture<SuiSelect<IOption, number>>;
    let select:SuiSelect<IOption, number>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SuiSelectModule],
            providers: [provideZonelessChangeDetection()]
        });

        fixture = TestBed.createComponent(SuiSelect<IOption, number>);
        select = fixture.componentInstance;
        fixture.autoDetectChanges();
    });

    it("should update the selected option after an asynchronous initial lookup without change detection", async () => {
        const option = { id: 1, name: "One" };
        fixture.componentRef.setInput("valueField", "id");
        fixture.componentRef.setInput("labelField", "name");
        select.searchService.setOptionsLookup((_query, initial) =>
            initial === undefined ? Promise.resolve([]) : Promise.resolve(option));

        select.writeValue(1);
        await fixture.whenStable();

        expect(select.selectedOption()).toEqual(option);
        expect(fixture.nativeElement.querySelector(".text").textContent).toContain("One");
    });

    it("should update the loading state after an asynchronous search without change detection", async () => {
        let resolveLookup!: (options:IOption[]) => void;
        select.searchService.setOptionsLookup(query => query
            ? new Promise<IOption[]>(resolve => resolveLookup = resolve)
            : Promise.resolve([]));
        await fixture.whenStable();

        select.setQuery("one");
        await fixture.whenStable();
        expect(fixture.nativeElement.classList.contains("loading")).toBe(true);

        resolveLookup([]);
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        await fixture.whenStable();

        expect(select.isSearching()).toBe(false);
        expect(fixture.nativeElement.querySelector(".menu").getAttribute("aria-busy")).toBe("false");
        expect(fixture.nativeElement.classList.contains("loading")).toBe(false);
    });
});

describe("Multi-select", () => {
    let fixture:ComponentFixture<SuiMultiSelect<IOption, number>>;
    let multiSelect:SuiMultiSelect<IOption, number>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SuiSelectModule],
            providers: [provideZonelessChangeDetection()]
        });

        fixture = TestBed.createComponent(SuiMultiSelect<IOption, number>);
        multiSelect = fixture.componentInstance;
        fixture.autoDetectChanges();
    });

    it("should update selected options after an asynchronous initial lookup without change detection", async () => {
        const option = { id: 1, name: "One" };
        fixture.componentRef.setInput("valueField", "id");
        fixture.componentRef.setInput("labelField", "name");
        multiSelect.searchService.setOptionsLookup((_query, initial) =>
            Promise.resolve(Array.isArray(initial) ? initial.map(() => option) : []));

        multiSelect.writeValue([1]);
        await fixture.whenStable();

        expect(multiSelect.selectedOptions()).toEqual([option]);
        expect(fixture.nativeElement.querySelector("sui-multi-select-label").textContent).toContain("One");
    });
});
