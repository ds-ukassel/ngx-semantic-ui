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

    public readonly deselected = output<T>();

    /** @deprecated Use deselected. */
    public get onDeselected() {
        return this.deselected;
    }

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
        this.handleDeselectKeyEvent(e, true);
    }

    public onDeselectSpaceKeydown(e:Event):void {
        this.handleDeselectKeyEvent(e, false);
    }

    public onDeselectKeyup(e:Event):void {
        this.handleDeselectKeyEvent(e, true);
    }

    private handleDeselectKeyEvent(e:Event, activate:boolean):void {
        e.preventDefault();
        e.stopPropagation();
        if (activate) {
            this.animateDeselection();
        }
    }

    private animateDeselection():void {
        this._transitionController.animate(
            new Transition("scale", 100, TransitionDirection.Out, () =>
                this.deselected.emit(this.value())));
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
