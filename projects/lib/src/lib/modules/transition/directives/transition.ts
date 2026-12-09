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

    public readonly suiTransition = input<TransitionController | undefined>();

    private readonly _registeredController = signal<TransitionController | undefined>(undefined);

    public readonly isVisible = computed(() =>
        (this.suiTransition() ?? this._registeredController())?.isVisible() ?? false);

    public readonly isHidden = computed(() =>
        (this.suiTransition() ?? this._registeredController())?.isHidden() ?? false);

    constructor() {
        // Register externally supplied controllers after Angular assigns the input.
        effect(() => {
            const controller = this.suiTransition();
            if (controller) {
                this.registerController(controller);
            }
        });
    }

    // Initialises the controller with the injected renderer and elementRef.
    public setTransitionController(transitionController:TransitionController):void {
        this._registeredController.set(transitionController);
        this.registerController(transitionController);
    }

    private registerController(transitionController:TransitionController):void {
        transitionController.registerRenderer(this._renderer);
        transitionController.registerElement(this._element.nativeElement);
    }
}
