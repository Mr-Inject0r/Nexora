/*
Copyright 2026 MatrixChat contributors
SPDX-License-Identifier: AGPL-3.0-only
*/

import React, { useEffect, useRef, type TouchEvent } from "react";
import { ChevronLeftIcon } from "@vector-im/compound-design-tokens/assets/web/icons";

import UIStore from "../../stores/UIStore";
import { _t } from "../../languageHandler";

interface Props {
    listVisible: boolean;
    onBack: () => void;
    children: React.ReactNode;
}

interface Swipe {
    x: number;
    y: number;
    direction: number;
}

/** Only the narrow layout owns touch navigation. MatrixChat still owns the current route. */
export default function MobileMessenger({ listVisible, onBack, children }: Props): React.ReactElement {
    const root = useRef<HTMLDivElement>(null);
    const swipe = useRef<Swipe | null>(null);

    useEffect(() => {
        const viewport = UIStore.instance.visualViewport;
        const pane = root.current;
        if (!viewport || !pane) return;
        // Some mobile browsers resize only the visual viewport when the keyboard opens.
        const resize = (): void => {
            if (viewport.scale !== 1 || !viewport.height) return;
            pane.style.maxHeight = viewport.height + "px";
            pane.style.top = viewport.offsetTop + "px";
        };
        resize();
        viewport.addEventListener("resize", resize);
        viewport.addEventListener("scroll", resize);
        return () => {
            viewport.removeEventListener("resize", resize);
            viewport.removeEventListener("scroll", resize);
        };
    }, []);

    const cancel = (): void => {
        swipe.current = null;
        root.current?.style.removeProperty("--swipe-offset");
    };

    const start = (event: TouchEvent<HTMLDivElement>): void => {
        cancel();
        const pane = event.currentTarget;
        if (listVisible || event.touches.length !== 1 || pane.querySelector(".mx_RightPanel_ResizeWrapper")) return;
        if (
            event.target instanceof Element &&
            event.target.closest(
                ".mx_EventTile_line, button, a, input, textarea, [contenteditable], video, audio, pre, [role=slider]",
            )
        )
            return;
        const { clientX: x, clientY: y } = event.touches[0];
        const rect = pane.getBoundingClientRect();
        const rtl = pane.matches(":lang(fa), :lang(ar), :lang(he), :lang(ur)");
        // Leave the outer edge to the browser's own history gesture.
        const distance = rtl ? rect.right - x : x - rect.left;
        if (distance >= 16 && distance <= 56) swipe.current = { x, y, direction: rtl ? -1 : 1 };
    };

    const move = (event: TouchEvent<HTMLDivElement>): void => {
        const origin = swipe.current;
        if (!origin) return;
        if (event.touches.length !== 1) return cancel();
        const dx = (event.touches[0].clientX - origin.x) * origin.direction;
        const dy = Math.abs(event.touches[0].clientY - origin.y);
        if (Math.max(Math.abs(dx), dy) < 10) return;
        if (dx < dy * 1.5) return cancel();
        event.currentTarget.style.setProperty("--swipe-offset", Math.min(dx * 0.45, 72) * origin.direction + "px");
    };

    const end = (event: TouchEvent<HTMLDivElement>): void => {
        const origin = swipe.current;
        cancel();
        if (!origin || listVisible || !event.changedTouches.length) return;
        const touch = event.changedTouches[0];
        const dx = (touch.clientX - origin.x) * origin.direction;
        if (dx >= 80 && dx > Math.abs(touch.clientY - origin.y) * 1.5 && !window.getSelection()?.toString()) onBack();
    };

    return (
        <div
            className="mx_Messenger"
            ref={root}
            data-pane={listVisible ? "list" : "detail"}
            onTouchStart={start}
            onTouchMove={move}
            onTouchEnd={end}
            onTouchCancel={cancel}
        >
            {!listVisible && (
                <button type="button" className="mx_Messenger_switch" onClick={onBack}>
                    <ChevronLeftIcon aria-hidden="true" />
                    {_t("room_list|list_title")}
                </button>
            )}
            <div className="mx_Messenger_columns">{children}</div>
        </div>
    );
}
