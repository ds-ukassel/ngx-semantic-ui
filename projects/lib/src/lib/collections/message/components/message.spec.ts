import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {SuiMessage} from './message';

describe("Message", () => {
    let fixture:ComponentFixture<SuiMessage>;
    let message:SuiMessage;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [SuiMessage],
            providers: [provideZonelessChangeDetection()]
        });

        fixture = TestBed.createComponent(SuiMessage);
        message = fixture.componentInstance;
        fixture.detectChanges();
    });

    it("should use the default signal values and render a dismiss button", () => {
        expect(message.isDismissable()).toBe(true);
        expect(message.isDismissed()).toBe(false);
        expect(message.transition()).toBe("fade");
        expect(message.transitionDuration()).toBe(300);
        expect(fixture.nativeElement.querySelector(".close.icon")).toBeTruthy();

        fixture.componentRef.setInput("isDismissable", false);
        fixture.detectChanges();

        expect(message.isDismissable()).toBe(false);
        expect(fixture.nativeElement.querySelector(".close.icon")).toBeNull();
    });

    it("should emit dismiss after the transition completes", () => {
        let dismissedMessage:SuiMessage | undefined;
        message.dismissed.subscribe(value => dismissedMessage = value);
        vi.spyOn(message.transitionController, "animate").mockImplementation(transition => transition.onComplete());

        message.dismiss();
        fixture.detectChanges();

        expect(message.isDismissed()).toBe(true);
        expect(dismissedMessage).toBe(message);
        expect(fixture.nativeElement.querySelector(".ui.message")).toBeNull();
    });
});
