import {Component, DebugElement, provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {beforeEach, describe, expect, it} from 'vitest';
import {SuiPaginationModule} from '../pagination.module';

import {SuiPagination} from './pagination';

@Component({
    template: `
<sui-pagination
    [collectionSize]="collectionSize()"
    [pageSize]="pageSize()"
    [maxSize]="maxSize()"
    [hasNavigationLinks]="hasNavigationLinks()"
    [hasBoundaryLinks]="hasBoundaryLinks()"
    [canRotate]="canRotate()"
    [hasEllipses]="hasEllipses()"
    [page]="currentPage()"
    (pageChange)="currentPage.set($event)"
></sui-pagination>
`,
    imports: [SuiPaginationModule]
})
export class TestHostComponent {
    public readonly collectionSize = signal<number | undefined>(10);
    public readonly pageSize = signal(10);
    public readonly maxSize = signal<number | undefined>(undefined);
    public readonly hasNavigationLinks = signal(true);
    public readonly hasBoundaryLinks = signal(false);
    public readonly canRotate = signal(false);
    public readonly hasEllipses = signal(true);
    public readonly currentPage = signal(1);
}

describe("Pagination", () => {

    let comp:TestHostComponent;
    let fixture:ComponentFixture<TestHostComponent>;
    let pagination:SuiPagination;
    let paginationElement:DebugElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SuiPaginationModule, TestHostComponent],
            providers: [provideZonelessChangeDetection()]
        });

        fixture = TestBed.createComponent(TestHostComponent);
        comp = fixture.componentInstance;

        paginationElement = fixture.debugElement.query(By.css("sui-pagination"));
        pagination = paginationElement.componentInstance;
    });

    it("should be created with default values", () => {
        expect(pagination).toBeTruthy();
        expect(pagination.pageSize()).toBe(10);
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(1);
        expect(pagination.showNavigationLinks()).toBe(true);
        expect(pagination.maxSize()).toBeUndefined();
        expect(pagination.pages()).toEqual([1]);
    });

    it("should emit pageChange", () => {
        comp.collectionSize.set(50);

        fixture.detectChanges();
        expect(pagination.collectionSize()).toEqual(comp.collectionSize());
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(5);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5]);

        pagination.page.set(2);
        fixture.detectChanges();
        expect(comp.currentPage()).toBe(2);
    });

    it("should automatically compute pages", () => {
        comp.collectionSize.set(50);

        fixture.detectChanges();
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(5);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5]);

        comp.collectionSize.set(100);
        comp.pageSize.set(25);

        fixture.detectChanges();
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(4);
        expect(pagination.pages()).toEqual([1, 2, 3, 4]);

        comp.collectionSize.set(101);
        comp.pageSize.set(25);

        fixture.detectChanges();
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(5);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5]);
    });

    it("should apply pagination (no ellipses)", () => {
        comp.hasEllipses.set(false);
        comp.collectionSize.set(100);
        comp.pageSize.set(10);
        comp.maxSize.set(5);

        fixture.detectChanges();
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5]);

        comp.maxSize.set(6);

        fixture.detectChanges();
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5, 6]);

        comp.currentPage.set(4);
        fixture.detectChanges();
        expect(pagination.page()).toBe(4);
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5, 6]);

        comp.currentPage.set(7);
        fixture.detectChanges();
        expect(pagination.page()).toBe(7);
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([7, 8, 9, 10]);
    });

    it("should apply rotation (no ellipses)", () => {
        comp.hasEllipses.set(false);
        comp.canRotate.set(true);
        comp.collectionSize.set(100);
        comp.pageSize.set(10);
        comp.maxSize.set(5);

        fixture.detectChanges();
        expect(pagination.page()).toBe(1);
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([1, 2, 3, 4, 5]);

        comp.currentPage.set(4);
        fixture.detectChanges();
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([2, 3, 4, 5, 6]);

        comp.currentPage.set(10);
        fixture.detectChanges();
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([6, 7, 8, 9, 10]);

        comp.maxSize.set(4);
        comp.currentPage.set(4);
        fixture.detectChanges();
        expect(pagination.page()).toBe(4);
        expect(pagination.pageCount()).toBe(10);
        expect(pagination.pages()).toEqual([2, 3, 4, 5]);
    });

    it("should force navigation links if needed", () => {
        comp.collectionSize.set(100);
        comp.pageSize.set(10);
        comp.maxSize.set(5);

        fixture.detectChanges();
        expect(pagination.pages().length).toBe(5);
        expect(pagination.showNavigationLinks()).toBe(true);

        comp.maxSize.set(10);
        comp.hasNavigationLinks.set(false);

        fixture.detectChanges();
        expect(pagination.pages().length).toBe(10);
        expect(pagination.showNavigationLinks()).toBe(false);

        comp.maxSize.set(5);

        fixture.detectChanges();
        expect(pagination.pages().length).toBe(5);
        expect(pagination.showNavigationLinks()).toBe(true);
    });

    it("should keep the start page number", () => {
        comp.collectionSize.set(100);
        comp.pageSize.set(10);
        comp.maxSize.set(5);
        comp.currentPage.set(5);

        fixture.detectChanges();
        expect(comp.currentPage()).toBe(5);
        expect(pagination.page()).toBe(5);
    });

    it("should preserve the selected page until the collection size is known", async () => {
        comp.collectionSize.set(undefined);
        comp.currentPage.set(3);

        fixture.detectChanges();
        expect(pagination.page()).toBe(3);
        expect(pagination.pages()).toEqual([3]);
        const activePage = paginationElement.nativeElement.querySelector("button[aria-current='page']");
        expect(activePage.textContent.trim()).toBe("3");
        expect(activePage.getAttribute("aria-label")).toBe("Page 3");
        expect(activePage.tagName).toBe("BUTTON");
        expect(paginationElement.nativeElement.textContent).not.toContain("1");
        expect(pagination.hasNext()).toBe(false);

        const nextButton = paginationElement.nativeElement.querySelector(".angle.right.icon").closest("button");
        expect(nextButton.disabled).toBe(true);
        nextButton.click();
        fixture.detectChanges();
        expect(pagination.page()).toBe(3);

        comp.collectionSize.set(50);
        fixture.detectChanges();
        expect(pagination.page()).toBe(3);
        expect(pagination.pageCount()).toBe(5);

        comp.collectionSize.set(20);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(comp.currentPage()).toBe(2);
        expect(pagination.page()).toBe(2);
    });

    it("should clamp the page using the current page size", async () => {
        comp.collectionSize.set(100);
        comp.pageSize.set(10);
        fixture.detectChanges();

        comp.pageSize.set(50);
        comp.currentPage.set(8);
        fixture.detectChanges();
        await fixture.whenStable();

        expect(pagination.page()).toBe(2);
        expect(pagination.pageCount()).toBe(2);
        expect(pagination.pages()).toEqual([1, 2]);
    });

    it("should keep the active page in sync when collection size is unknown", () => {
        comp.collectionSize.set(undefined);
        comp.currentPage.set(3);
        fixture.detectChanges();

        const previousButton = paginationElement.nativeElement.querySelector(".angle.left.icon").closest("button");
        previousButton.focus();
        expect(document.activeElement).toBe(previousButton);
        previousButton.click();
        fixture.detectChanges();

        expect(pagination.page()).toBe(2);
        expect(pagination.pages()).toEqual([2]);
        expect(paginationElement.nativeElement.querySelector("button[aria-current='page']").textContent.trim()).toBe("2");
    });
});
