import {
  Component,
  HostListener,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {HandledEvent} from '../../../misc/util/internal';
import {SuiTransition, Transition, TransitionController, TransitionDirection} from '../../transition/internal';
import {IOptionContext} from '../classes/select-base';

@Component({
  selector: "sui-multi-select-label",
  templateUrl: './multi-select-label.html',
  imports: [NgTemplateOutlet],
  host: {"class": "ui label"}
})
export class SuiMultiSelectLabel<T> extends SuiTransition {
    public readonly value = input.required<T>();

    public readonly query = input<string | undefined>();

    // Keep the public property name while exposing the existing `deselected` event.
    // eslint-disable-next-line @angular-eslint/no-output-rename, @angular-eslint/no-output-on-prefix
    public readonly onDeselected = output<T>({alias: "deselected"});

    public readonly formatter = input.required<(obj:T) => string>();

    public readonly template = input<TemplateRef<IOptionContext<T>> | undefined>();

    private _transitionController:TransitionController;

    constructor() {
        super();

        // Animate labels in and out independently of the select dropdown.
        this._transitionController = new TransitionController(false, "inline-block");
        this.setTransitionController(this._transitionController);
        this._transitionController.animate(new Transition("scale", 100, TransitionDirection.In));
    }

    public deselectOption(e:HandledEvent):void {
        e.eventHandled = true;
        this.animateDeselection();
    }

    public onDeselectKeydown(e:Event):void {
        e.preventDefault();
        e.stopPropagation();
        this.animateDeselection();
    }

    public onDeselectSpaceKeydown(e:Event):void {
        e.preventDefault();
        e.stopPropagation();
    }

    public onDeselectKeyup(e:Event):void {
        e.preventDefault();
        e.stopPropagation();
        this.animateDeselection();
    }

    private animateDeselection():void {
        this._transitionController.animate(
            new Transition("scale", 100, TransitionDirection.Out, () =>
                this.onDeselected.emit(this.value())));
    }

    // Keep the generated keypress from reaching the select's legacy Enter handler.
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
