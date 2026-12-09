import {computed, Directive, ElementRef, effect, inject, input, Renderer2, signal} from '@angular/core';
import {TransitionController} from '../classes/transition-controller';

@Directive({
    selector: "[suiTransition]",
    host: {
        "class": "transition",
        "[class.visible]": "isVisible()",
        "[class.hidden]": "isHidden()"
    },
    exportAs: "transition"
})
export class SuiTransition {
    protected _renderer = inject(Renderer2);
    protected _element = inject(ElementRef);

    // Each transition must have a controller associated that dispatches the transitions.
    private readonly _controller = signal<TransitionController | undefined>(undefined);

    public readonly suiTransition = input<TransitionController | undefined>();

    public readonly isVisible = computed(() => this._controller()?.isVisible() ?? false);

    public readonly isHidden = computed(() => this._controller()?.isHidden() ?? false);

    constructor() {
        effect(() => {
            const controller = this.suiTransition();
            if (controller) {
                this.setTransitionController(controller);
            }
        });
    }

    // Initialises the controller with the injected renderer and elementRef.
    public setTransitionController(transitionController:TransitionController):void {
        this._controller.set(transitionController);
        transitionController.registerRenderer(this._renderer);
        transitionController.registerElement(this._element.nativeElement);
    }
}
