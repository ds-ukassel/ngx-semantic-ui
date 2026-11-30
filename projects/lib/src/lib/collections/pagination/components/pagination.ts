import {Component, computed, effect, input, model} from '@angular/core';

@Component({
    selector: "sui-pagination",
    host: {
        "class": "ui pagination menu",
        "role": "navigation",
        "aria-label": "Pagination"
    },
    templateUrl: './pagination.html',
    styleUrl: './pagination.css',
})
export class SuiPagination {

    public readonly maxSize = input<number, number | undefined>(undefined, {
        transform: (value: number | undefined) => (value != undefined) ? Math.max(value, 1) : undefined
    });

    public readonly pageSize = input(10);

    public readonly collectionSize = input<number, number | undefined>(undefined, {
        transform: (value: number | undefined) => (value != undefined) ? Math.max(value, 0) : undefined
    });

    public readonly hasNavigationLinks = input(true);
    public readonly hasBoundaryLinks = input(false);
    public readonly canRotate = input(false);
    public readonly hasEllipses = input(true);

    public readonly page = model(1);

    public readonly pageCount = computed(() => {
        const collectionSize = this.collectionSize();
        return (collectionSize != undefined)
            ? Math.max(1, Math.ceil(collectionSize / this.pageSize()))
            : 1;
    });

    public readonly currentPage = computed(() => this.normalizePage(this.page()));
    public readonly hasPrevious = computed(() => this.currentPage() > 1);
    public readonly hasNext = computed(() => this.collectionSize() != undefined && this.currentPage() < this.pageCount());
    public readonly showNavigationLinks = computed(() => {
        const maxSize = this.maxSize() || this.pageCount();
        return this.hasNavigationLinks() || maxSize < this.pageCount();
    });
    public readonly pages = computed(() => this.computePages());

    constructor() {
        effect(() => {
            const page = this.page();
            const currentPage = this.currentPage();
            if (page !== currentPage) {
                this.page.set(currentPage);
            }
        });
    }

    public setPage(newPage:number):void {
        const page:number = this.normalizePage(newPage);
        if (page !== this.page()) {
            this.page.set(page);
        }
    }

    private normalizePage(newPage:number):number {
        const page:number = Number.isInteger(newPage) ? Math.max(newPage, 1) : 1;
        return (this.collectionSize() != undefined) ? Math.min(page, this.pageCount()) : page;
    }

    private computePages():number[] {
        if (this.collectionSize() == undefined) {
            return [this.currentPage()];
        }

        const pageCount = this.pageCount();
        const requestedMaxSize = this.maxSize();
        const maxSize = (requestedMaxSize != undefined) ? Math.min(requestedMaxSize, pageCount) : pageCount;
        const page = this.currentPage();
        let start = 0;
        let end = pageCount;

        if (this.canRotate()) {
            const leftOffset = Math.floor(maxSize / 2);
            const rightOffset = maxSize % 2 === 0 ? leftOffset - 1 : leftOffset;

            if (page <= leftOffset) {
                end = maxSize;
            } else if (pageCount - page < leftOffset) {
                start = pageCount - maxSize;
            } else {
                start = page - leftOffset - 1;
                end = page + rightOffset;
            }
        } else {
            start = (Math.ceil(page / maxSize) - 1) * maxSize;
            end = start + maxSize;
        }

        return Array.from({length: Math.min(end, pageCount) - start}, (_, i) => start + i + 1);
    }
}
