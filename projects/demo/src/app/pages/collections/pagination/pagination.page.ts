import {ChangeDetectionStrategy, Component, forwardRef, OnInit, signal} from '@angular/core';
import {rxResource} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {delay, of} from 'rxjs';
import {SuiCheckboxModule, SuiPaginationModule} from 'lib';
import {ApiComponent, ApiDefinition} from '../../../components/api/api.component';
import {ExampleComponent} from '../../../components/example/example.component';
import {PageContentComponent} from '../../../components/page-content/page-content.component';
import {PageTitleComponent} from '../../../components/page-title/page-title.component';

const exampleStandardTemplate = `
<div class="ui segments">
    <div class="ui segment">
        <sui-pagination [collectionSize]="100"
                        [pageSize]="10"
                        [hasNavigationLinks]="navigation"
                        [hasBoundaryLinks]="boundary"
                        [(page)]="selectedPage">
        </sui-pagination>
    </div>
    <div class="ui segment">
        <p>Current page: {{ selectedPage }}</p>
        <div class="ui small form">
            <div class="field">
                <sui-checkbox [(ngModel)]="navigation">Navigation Links?</sui-checkbox>
            </div>
            <div class="field">
                <sui-checkbox [(ngModel)]="boundary">Boundary Links?</sui-checkbox>
            </div>
        </div>
    </div>
</div>
`;

const exampleMaxSizeTemplate = `
<div class="ui segments">
    <div class="ui segment">
        <sui-pagination [collectionSize]="100"
                        [pageSize]="10"
                        [maxSize]="maxSize"
                        [hasEllipses]="ellipses"
                        [(page)]="selectedPage">
        </sui-pagination>
    </div>
    <div class="ui segment">
        <p>Current page: {{ selectedPage }}</p>
        <div class="ui small form">
            <div class="field">
                <sui-checkbox [(ngModel)]="ellipses">Ellipses?</sui-checkbox>
            </div>
            <div class="field">
                <label>Max Size</label>
                <input type="number" [(ngModel)]=maxSize>
            </div>
        </div>
    </div>
</div>
`;

const exampleRotationTemplate = `
<div class="ui segments">
    <div class="ui segment">
        <sui-pagination [collectionSize]="100"
                        [pageSize]="10"
                        [maxSize]="maxSize"
                        [hasEllipses]="ellipses"
                        [canRotate]="true"
                        [(page)]="selectedPage">
        </sui-pagination>
    </div>
    <div class="ui segment">
        <p>Current page: {{ selectedPage }}</p>
        <div class="ui small form">
            <div class="field">
                <sui-checkbox [(ngModel)]="ellipses">Ellipses?</sui-checkbox>
            </div>
            <div class="field">
                <label>Max Size</label>
                <input type="number" [(ngModel)]=maxSize>
            </div>
        </div>
    </div>
</div>
`;

const exampleAsyncTemplate = `
<sui-pagination
  [collectionSize]="totalResource.value()?.collectionSize"
  [pageSize]="10"
  [page]="selectedPage()"
  (pageChange)="selectedPage.set($event)"
></sui-pagination>
@if (totalResource.value() === undefined) {
    <p>Loading collection size...</p>
} @else {
    <p>Loaded {{ totalResource.value()?.collectionSize }} items for page {{ totalResource.value()?.page }}. Current page: {{ selectedPage() }}</p>
}
`;

@Component({
    selector: "demo-page-pagination",
    templateUrl: "./pagination.page.html",
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        PageTitleComponent,
        PageContentComponent,
        ExampleComponent,
        forwardRef(() => PaginationExampleStandard),
        forwardRef(() => PaginationExampleMaxSize),
        forwardRef(() => PaginationExampleRotation),
        forwardRef(() => PaginationExampleAsync),
        ApiComponent,
    ]
})
export class PaginationPage {
    public api:ApiDefinition = [
        {
            selector: "<sui-pagination>",
            properties: [
                {
                    name: "collectionSize",
                    type: "number",
                    description: "Sets the number of items in the collection. Can be undefined while an asynchronous collection size is loading.",
                    required: true
                },
                {
                    name: "maxSize",
                    type: "number",
                    description: "Sets the maximum number of pages shown (boundary, navigation & ellipses excluded)."
                },
                {
                    name: "hasBoundaryLinks",
                    type: "boolean",
                    description: "Whether to show the boundary links (<code><<</code> and <code>>></code>).",
                    defaultValue: "false"
                },
                {
                    name: "hasNavigationLinks",
                    type: "boolean",
                    description: "Whether to show the navigation links (<code><</code> and <code>></code>). " +
                        "Forced to be displayed when <code>maxSize > pageCount</code>.",
                    defaultValue: "true"
                },
                {
                    name: "hasEllipses",
                    type: "boolean",
                    description: "Whether to show ellipsis symbols & first/last page numbers when <code>maxSize > pageCount</code>.",
                    defaultValue: "true"
                },
                {
                    name: "canRotate",
                    type: "boolean",
                    description: "Whether to rotate pages when <code>maxSize > pageCount</code>. " +
                        "Current page will be in the middle.",
                    defaultValue: "false"
                },
                {
                    name: "page",
                    type: "number",
                    description: "Sets the current page.",
                    defaultValue: "1"
                },
                {
                    name: "pageSize",
                    type: "number",
                    description: "Sets the number of items in each page.",
                    defaultValue: "10"
                }
            ],
            events: [
                {
                    name: "pageChange",
                    type: "number",
                    description: "Fires whenever the current page is changed. <code>[(page)]</code> syntax is supported."
                }
            ]
        }
    ];

    public exampleStandardTemplate:string = exampleStandardTemplate;
    public exampleMaxSizeTemplate:string = exampleMaxSizeTemplate;
    public exampleRotationTemplate:string = exampleRotationTemplate;
    public exampleAsyncTemplate:string = exampleAsyncTemplate;
}


@Component({
    selector: "example-pagination-standard",
    template: exampleStandardTemplate,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [SuiPaginationModule, SuiCheckboxModule, FormsModule]
})
export class PaginationExampleStandard implements OnInit {

    public selectedPage!:number;
    public navigation!:boolean;
    public boundary!:boolean;

    public ngOnInit():void {
        this.selectedPage = 1;
        this.navigation = true;
        this.boundary = false;
    }
}

@Component({
    selector: "example-pagination-maxsize",
    template: exampleMaxSizeTemplate,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [SuiPaginationModule, SuiCheckboxModule, FormsModule]
})
export class PaginationExampleMaxSize implements OnInit {

    public selectedPage!:number;
    public ellipses!:boolean;
    public maxSize!:number;

    public ngOnInit():void {
        this.selectedPage = 1;
        this.ellipses = true;
        this.maxSize = 5;
    }
}

@Component({
    selector: "example-pagination-rotation",
    template: exampleRotationTemplate,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [SuiPaginationModule, SuiCheckboxModule, FormsModule]
})
export class PaginationExampleRotation implements OnInit {

    public selectedPage!:number;
    public ellipses!:boolean;
    public maxSize!:number;

    public ngOnInit():void {
        this.selectedPage = 1;
        this.ellipses = false;
        this.maxSize = 5;
    }
}

@Component({
    selector: "example-pagination-async",
    template: exampleAsyncTemplate,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SuiPaginationModule]
})
export class PaginationExampleAsync {
    public readonly selectedPage = signal(3);
    public readonly totalResource = rxResource({
        params: () => ({page: this.selectedPage()}),
        stream: ({params}) => of({page: params.page, collectionSize: 57}).pipe(delay(1200))
    });
}

export const PaginationPageComponents = [
    PaginationPage,
    PaginationExampleStandard,
    PaginationExampleMaxSize,
    PaginationExampleRotation,
    PaginationExampleAsync,
];
