import {
  Component,
  effect,
  HostListener,
  inject,
  input,
  output,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import {HandledEvent, SuiComponentFactory} from '../../../misc/util/internal';
import {SuiTransition, Transition, TransitionController, TransitionDirection} from '../../transition/internal';
import {IOptionContext} from '../classes/select-base';

@Component({
  selector: "sui-multi-select-label",
  templateUrl: './multi-select-label.html',
  host: {"class": "ui label"}
})
export class SuiMultiSelectLabel<T> extends SuiTransition {
    private readonly componentFactory = inject(SuiComponentFactory);

    public readonly value = input.required<T>();

    public readonly query = input<string | undefined>();

    public readonly deselected = output<T>();

    public readonly formatter = input.required<(obj:T) => string>();

    public readonly template = input<TemplateRef<IOptionContext<T>> | undefined>();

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

    private _transitionController:TransitionController;

    constructor() {
        super();

        this._transitionController = new TransitionController(false, "inline-block");
        this.setTransitionController(this._transitionController);
        this._transitionController.animate(new Transition("scale", 100, TransitionDirection.In));
    }

    public deselectOption(e:HandledEvent):void {
        e.eventHandled = true;
        this._transitionController.animate(
            new Transition("scale", 100, TransitionDirection.Out, () =>
                this.deselected.emit(this.value())));
    }

    public onDeselectKeydown(e:Event):void {
        e.preventDefault();
        e.stopPropagation();
        this._transitionController.animate(
            new Transition("scale", 100, TransitionDirection.Out, () =>
                this.deselected.emit(this.value())));
    }

    @HostListener("keypress", ["$event"])
    public onKeyPress(e:KeyboardEvent):void {
        if (e.key === "Enter" || e.key === " ") {
            e.stopPropagation();
        }
    }

    @HostListener("click", ["$event"])
    public onClick(e:HandledEvent):void {
        e.eventHandled = true;
    }
}
