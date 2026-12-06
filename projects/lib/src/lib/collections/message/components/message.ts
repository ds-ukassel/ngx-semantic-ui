import { Component, input, output, signal } from "@angular/core";
import { TransitionController, Transition, TransitionDirection } from "../../../modules/transition/internal";
import { SuiTransition } from "../../../modules/transition/directives/transition";

export interface IMessage {
    dismiss():void;
}

@Component({
    selector: "sui-message",
    template: `
@if (!isDismissed()) {
  <div class="ui message {{ class() }}" [suiTransition]="transitionController">
    @if (isDismissable()) {
      <i class="close icon" role="button" tabindex="0" (click)="dismiss()" (keyup.enter)="dismiss()" (keyup.space)="dismiss()"></i>
    }
    <ng-content></ng-content>
  </div>
}
`,
    styles: [`
/* Fix for CSS Bug */
.ui.icon.visible.message {
    display: flex !important;
}
`],
    imports: [SuiTransition]
})
export class SuiMessage implements IMessage {
    public readonly isDismissable = input(true);

    // Keep the existing public event name for compatibility.
    // eslint-disable-next-line @angular-eslint/no-output-rename
    public readonly dismissed = output<SuiMessage>({alias: "dismiss"});

    public readonly isDismissed = signal(false);

    public readonly transitionController:TransitionController;

    public readonly transition = input("fade");

    public readonly transitionDuration = input(300);

    public readonly class = input("");

    constructor() {
        this.transitionController = new TransitionController();
    }

    public dismiss():void {
        this.transitionController.animate(new Transition(this.transition(), this.transitionDuration(), TransitionDirection.Out, () => {
            this.isDismissed.set(true);
            this.dismissed.emit(this);
        }));
    }
}
