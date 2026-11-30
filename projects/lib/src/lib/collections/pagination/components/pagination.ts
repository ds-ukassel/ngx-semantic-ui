import {ChangeDetectionStrategy, Component, EventEmitter, HostBinding, Input, OnChanges, Output} from '@angular/core';

@Component({
    selector: "sui-pagination",
    template: `
@if (hasBoundaryLinks) {
  <a class="item"  (click)="setPage(1)" [class.disabled]="page===1">
    <span><i class="angle double left icon"></i></span>
  </a>
}
@if (hasNavigationLinks) {
  <a class="item" (click)="setPage(page-1)" [class.disabled]="!hasPrevious()">
    <span><i class="angle left icon"></i></span>
  </a>
}
@if (hasEllipses && collectionSize != undefined) {
  @if (pages[0] !== 1) {
    <a class="item" (click)="setPage(1)">
      <span>1</span>
    </a>
  }
  @if (pages[0] > 2) {
    <a class="disabled item">...</a>
  }
}
@for (p of pages; track p) {
  <a class="item" [class.active]="p===page" (click)="setPage(p)">
    {{ p }}
  </a>
}
@if (hasEllipses && collectionSize != undefined) {
  @if (pages[pages.length - 1] < pageCount - 1) {
    <a class="disabled item">...</a>
  }
  @if (pages[pages.length - 1] !== pageCount) {
    <a class="item" (click)="setPage(pageCount)">
      <span>{{ pageCount }}</span>
    </a>
  }
}
@if (hasNavigationLinks) {
  <a class="item" (click)="hasNext() && setPage(page+1)" [class.disabled]="!hasNext()">
    <span><i class="angle right icon"></i></span>
  </a>
}
@if (hasBoundaryLinks) {
  <a class="item"  (click)="hasNext() && setPage(pageCount)" [class.disabled]="!hasNext()">
    <span><i class="angle double right icon"></i></span>
  </a>
}
`,
    styles: [`
:host .item {
    transition: none;
}
`],
    changeDetection: ChangeDetectionStrategy.Eager,
})
export class SuiPagination implements OnChanges {

    @HostBinding("class.ui")
    @HostBinding("class.pagination")
    @HostBinding("class.menu")
    public readonly hasClasses:boolean;

    // Public members
    public pageCount:number;

    @Output()
    public pageChange:EventEmitter<number>;

    // Private members
    private _maxSize?:number;
    private _collectionSize?:number;
    private _page:number;
    private _pages:number[];
    private _hasNavigationLinks!:boolean;

    @Input()
    public get maxSize():number|undefined {
        return this._maxSize;
    }

    public set maxSize(value:number | undefined) {
        this._maxSize = (value != undefined) ? Math.max(value, 1) : undefined;
    }

    @Input()
    public pageSize:number;

    @Input()
    public get collectionSize():number|undefined {
        return this._collectionSize;
    }

    public set collectionSize(value:number|undefined) {
        this._collectionSize = (value != undefined) ? Math.max(value, 0) : undefined;
        this.pageCount = (this._collectionSize != undefined)
            ? Math.max(1, Math.ceil(this._collectionSize / this.pageSize))
            : 1;
    }

    @Input()
    public get hasNavigationLinks():boolean {
        const maxSize = this._maxSize || this.pageCount;
        return this._hasNavigationLinks || maxSize < this.pageCount;
    }

    public set hasNavigationLinks(value:boolean) {
        this._hasNavigationLinks = value;
    }

    @Input()
    public hasBoundaryLinks:boolean;

    @Input()
    public canRotate:boolean;

    @Input()
    public hasEllipses:boolean;

    @Input()
    public get page():number {
        return this._page;
    }

    public set page(value:number) {
        const page:number = this.normalizePage(value);
        if (page !== value) {
            this._page = page;
            this.updatePages();
            this.emitPageChangeAfterCurrentCheck(page);
        } else {
            this.setPage(value);
        }
    }

    public get pages():number[] {
        return this._pages;
    }

    constructor() {
        this.hasClasses = true;
        this.pageChange = new EventEmitter<number>();

        this.pageSize = 10;
        this._page = 1;
        this._pages = [];
        this.pageCount = 1;
        this.hasNavigationLinks = true;
        this.hasBoundaryLinks = false;
        this.canRotate = false;
        this.hasEllipses = true;
    }

    // Public methods
    public hasPrevious():boolean {
        return this.page > 1;
    }

    public hasNext():boolean {
        return this._collectionSize != undefined && this.page < this.pageCount;
    }

    public setPage(newPage:number):void {
        const value:number = this.normalizePage(newPage);
        if (value !== this._page) {
            this._page = value;
            this.updatePages();
            this.pageChange.emit(this._page);
        }
    }

    // Lifecycle hooks
    public ngOnChanges():void {
        this.updatePages();
    }

    // Private methods
    private updatePages():void {
        if (this._collectionSize == undefined) {
            this.pageCount = 1;
            this._pages = [this._page];
            return;
        }

        this.pageCount = Math.max(1, Math.ceil(this._collectionSize / this.pageSize));
        const page:number = this.normalizePage(this._page);
        if (page !== this._page) {
            this._page = page;
            this.emitPageChangeAfterCurrentCheck(page);
        }

        const [start, end] = this.applyPagination();

        this._pages = Array<number>(end - start)
            .fill(start + 1)
            .map((s, i) => s + i);
    }

    private normalizePage(newPage:number):number {
        const page:number = Number.isInteger(newPage) ? Math.max(newPage, 1) : 1;
        const pageCount = (this._collectionSize != undefined)
            ? Math.max(1, Math.ceil(this._collectionSize / this.pageSize))
            : undefined;
        return (pageCount != undefined) ? Math.min(page, pageCount) : page;
    }

    private emitPageChangeAfterCurrentCheck(page:number):void {
        queueMicrotask(() => {
            if (this._page === page) {
                this.pageChange.emit(page);
            }
        });
    }

    private applyPagination():[number, number] {
        const maxSize = (this.maxSize != undefined) ? Math.min(this.maxSize, this.pageCount) : this.pageCount;

        const page = Math.ceil(this.page / maxSize) - 1;
        let start = 0;
        let end = this.pageCount;

        if (this.canRotate) {
            const leftOffset = Math.floor(maxSize / 2);
            const rightOffset = maxSize % 2 === 0 ? leftOffset - 1 : leftOffset;

            if (this.page <= leftOffset) {
                end = maxSize;
            } else if (this.pageCount - this.page < leftOffset) {
                start = this.pageCount - maxSize;
            } else {
                start = this.page - leftOffset - 1;
                end = this.page + rightOffset;
            }
        } else {
            start = page * maxSize;
            end = start + maxSize;
        }

        return [start, Math.min(end, this.pageCount)];
    }
}
