/*
 * Bittorrent Client using Qt and libtorrent.
 * Copyright (C) 2018  Thomas Piccirello <thomas@piccirello.com>
 *
 * This program is free software; you can redistribute it and/or
 * modify it under the terms of the GNU General Public License
 * as published by the Free Software Foundation; either version 2
 * of the License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, write to the Free Software
 * Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301, USA.
 *
 * In addition, as a special exception, the copyright holders give permission to
 * link this program with the OpenSSL project's "OpenSSL" library (or with
 * modified versions of it that use the same license as the "OpenSSL" library),
 * and distribute the linked executables. You must obey the GNU General Public
 * License in all respects for all of the code used other than "OpenSSL".  If you
 * modify file(s), you may extend this exception to your version of the file(s),
 * but you are not obligated to do so. If you do not wish to do so, delete this
 * exception statement from your version.
 */

"use strict";

window.qBittorrent ??= {};
window.qBittorrent.AllPeers ??= (() => {
    const exports = () => {
        return {
            init: init,
            load: load,
            unload: unload
        };
    };

    const allPeersTable = new window.qBittorrent.DynamicTable.AllPeersTable();
    let syncAllPeersTimer = -1;
    let syncAllPeersInProgress = false;
    let syncAllPeersLastResponseId = 0;

    const init = () => {
        const allPeersContextMenu = new window.qBittorrent.ContextMenu.ContextMenu({
            targets: "#allPeersTableDiv tbody tr",
            menu: "allPeersMenu",
            actions: {
                banPeer: (element, ref) => {
                    const selectedPeers = getSelectedPeers();
                    if (selectedPeers.length === 0)
                        return;

                    if (confirm("QBT_TR_JS(Are you sure you want to permanently ban the selected peers?)QBT_TR[CONTEXT=PeerListWidget]")) {
                        fetch("api/v2/transfer/banPeers", {
                            method: "POST",
                            body: new URLSearchParams({
                                peers: selectedPeers.join("|")
                            })
                        });
                    }
                }
            },
            offsets: {
                x: 0,
                y: 2
            }
        });

        document.getElementById("copyAllPeersInfo").addEventListener("click", async (event) => {
            await clipboardCopy(getSelectedPeers().join("\n"));
        });

        allPeersTable.setup("allPeersTableDiv", "allPeersTableFixedHeaderDiv", allPeersContextMenu);

        MochaUI.Panels.instances.AllPeersPanel.contentEl.style.height = "100%";

        load();
    };

    const load = () => {
        syncAllPeersWithInterval(100);
    };

    const unload = () => {
        clearTimeout(syncAllPeersTimer);
        syncAllPeersTimer = -1;
    };

    const getSelectedPeers = () => {
        const peers = allPeersTable.selectedRowsIds().map((rowId) => {
            const peer = allPeersTable.getRow(rowId).full_data;
            if (peer.i2p_dest !== undefined)
                return peer.i2p_dest;
            return peer.ip.includes(":") ? `[${peer.ip}]:${peer.port}` : `${peer.ip}:${peer.port}`;
        });
        return [...new Set(peers)];
    };

    const syncAllPeersWithInterval = (interval) => {
        if (syncAllPeersInProgress)
            return;

        clearTimeout(syncAllPeersTimer);
        syncAllPeersTimer = setTimeout(syncAllPeersData, interval);
    };

    const syncAllPeersData = () => {
        if (document.hidden || document.getElementById("allPeersTabColumn").classList.contains("invisible"))
            return;

        syncAllPeersInProgress = true;
        let nextInterval = serverSyncMainDataInterval;

        const url = new URL("api/v2/sync/peers", window.location);
        url.search = new URLSearchParams({
            rid: syncAllPeersLastResponseId
        });
        fetch(url, {
                method: "GET",
                cache: "no-store"
            })
            .then(async (response) => {
                if (!response.ok) {
                    document.getElementById("error_div").textContent = "QBT_TR_JS(qBittorrent client is not reachable)QBT_TR[CONTEXT=HttpServer]";
                    nextInterval = 10000;
                    return;
                }

                const responseJSON = await response.json();

                document.getElementById("error_div").textContent = "";

                const fullUpdate = (responseJSON["full_update"] === true);
                if (fullUpdate)
                    allPeersTable.clear();
                syncAllPeersLastResponseId = responseJSON["rid"];

                for (const [key, peer] of Object.entries(responseJSON["peers"] ?? {})) {
                    peer["rowId"] = key;

                    if (peer["i2p_dest"] !== undefined) {
                        peer["ip"] = peer["i2p_dest"];
                        peer["port"] = "N/A";
                    }

                    allPeersTable.updateRowData(peer);
                }
                for (const key of (responseJSON["peers_removed"] ?? []))
                    allPeersTable.removeRow(key);
                allPeersTable.updateTable(fullUpdate);

                if (responseJSON["show_flags"] !== undefined) {
                    allPeersTable.columns["country"].force_hide = !responseJSON["show_flags"];
                    allPeersTable.updateColumn("country");
                }
            })
            .catch((error) => {
                console.error(error);

                document.getElementById("error_div").textContent = "QBT_TR_JS(qBittorrent client is not reachable)QBT_TR[CONTEXT=HttpServer]";
                nextInterval = 10000;
            })
            .finally(() => {
                syncAllPeersInProgress = false;
                syncAllPeersWithInterval(nextInterval);
            });
    };

    return exports();
})();
Object.freeze(window.qBittorrent.AllPeers);
