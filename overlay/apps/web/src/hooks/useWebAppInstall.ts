/*
Copyright 2026 MatrixChat contributors

SPDX-License-Identifier: AGPL-3.0-only
*/

import { useSyncExternalStore } from "react";

import { getInstallMethod, promptInstall, subscribeToInstall } from "../utils/webAppInstall";
import { _t } from "../languageHandler";
import Modal from "../Modal";
import InfoDialog from "../components/views/dialogs/InfoDialog";

/** Share one browser installation action between the account menu and the sign-in page. */
export function useWebAppInstall(): { label: string; install: () => void } | undefined {
    const method = useSyncExternalStore(subscribeToInstall, getInstallMethod);
    if (!method) return undefined;

    const label = _t("pwa|install");
    const install = (): void => {
        if (method === "prompt") {
            void promptInstall().catch(() => {
                Modal.createDialog(InfoDialog, { title: label, description: _t("pwa|retry") });
            });
        } else {
            Modal.createDialog(InfoDialog, {
                title: label,
                description: method === "ios" ? _t("pwa|ios") : _t("pwa|mac"),
            });
        }
    };
    return { label, install };
}
