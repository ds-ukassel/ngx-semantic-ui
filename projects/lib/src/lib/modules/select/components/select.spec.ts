import {Component, provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {KeyCode} from '../../../misc/util/internal';
import {beforeEach, describe, expect, it} from 'vitest';
import {SuiSelectModule} from '../select.module';
import {SuiDropdownMenu} from '../../dropdown/directives/dropdown-menu';
import {SuiMultiSelect} from './multi-select';
import {SuiMultiSelectLabel} from './multi-select-label';
import {SuiSelect} from './select';
import {SuiSelectOption} from './select-option';

interface IOption {
    id:number;
    name:string;
}

@Component({
    imports: [SuiSelectModule],
    template: `
        <sui-select [isSearchable]="true">
            <sui-select-option [value]="first">{{ first.name }}</sui-select-option>
            <sui-select-option [value]="second">{{ second.name }}</sui-select-option>
        </sui-select>
    `
})
class SelectWithProjectedOptions {
    public first:IOption = { id: 1, name: "One" };
    public second:IOption = { id: 2, name: "Two" };
}

@Component({
    imports: [SuiMultiSelectLabel],
    template: `
<ng-template #label let-value let-query="query">{{ value.name }}:{{ query }}</ng-template>
<sui-multi-select-label [value]="value()" [query]="query()" [formatter]="formatter"
  [template]="label"></sui-multi-select-label>
`
})
class MultiSelectLabelHost {
    public value = signal({id: 1, name: "One"});
    public query = signal("first");
    public formatter = (value: IOption) => value.name;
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

    it("should keep projected options available to dropdown keyboard navigation", async () => {
        const fixture = TestBed.createComponent(SelectWithProjectedOptions);
        fixture.detectChanges();
        await fixture.whenStable();

        const menu = fixture.debugElement.query(By.directive(SuiDropdownMenu))
            .injector.get(SuiDropdownMenu);
        const options = fixture.debugElement.queryAll(By.directive(SuiSelectOption))
            .map(debugElement => debugElement.componentInstance);

        expect(menu.updateSelection(options[0], KeyCode.Down)).toBe(options[1]);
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

    it("should update the label template context when its value or query changes", () => {
        const labelFixture = TestBed.createComponent(MultiSelectLabelHost);
        labelFixture.detectChanges();
        expect(labelFixture.nativeElement.textContent).toContain("One:first");

        labelFixture.componentInstance.value.set({id: 2, name: "Two"});
        labelFixture.componentInstance.query.set("second");
        labelFixture.detectChanges();

        expect(labelFixture.nativeElement.textContent).toContain("Two:second");
    });
});
