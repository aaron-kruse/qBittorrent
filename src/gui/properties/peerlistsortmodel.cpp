/*
 * Bittorrent Client using Qt and libtorrent.
 * Copyright (C) 2013  Nick Tiskov <daymansmail@gmail.com>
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

#include "peerlistsortmodel.h"

#include <QMetaType>

#include "base/bittorrent/peeraddress.h"
#include "base/global.h"
#include "peerlistwidget.h"

namespace
{
    int adjustSubSortColumn(const int column)
    {
        return ((column >= 0) && (column < PeerListWidget::IP_HIDDEN))
                   ? column : PeerListWidget::IP;
    }
}

PeerListSortModel::PeerListSortModel(const QString &settingsGroup, QObject *parent)
    : QSortFilterProxyModel(parent)
    , m_subSortColumn {settingsGroup + u"/SubSortColumn"_s, PeerListWidget::IP, adjustSubSortColumn}
    , m_subSortOrder {settingsGroup + u"/SubSortOrder"_s, 0}
{
    setSortRole(UnderlyingDataRole);
}

void PeerListSortModel::sort(const int column, const Qt::SortOrder order)
{
    if ((m_lastSortColumn != column) && (m_lastSortColumn != -1))
    {
        m_subSortColumn = m_lastSortColumn;
        m_subSortOrder = m_lastSortOrder;
    }
    m_lastSortColumn = column;
    m_lastSortOrder = ((order == Qt::AscendingOrder) ? 0 : 1);

    QSortFilterProxyModel::sort(column, order);
}

int PeerListSortModel::compare(const QModelIndex &left, const QModelIndex &right) const
{
    switch (left.column())
    {
    case PeerListWidget::IP:
        {
            const QMetaType peerAddressType = QMetaType::fromType<BitTorrent::PeerAddress>();
            const QVariant leftData = left.data(UnderlyingDataRole);
            const QVariant rightData = right.data(UnderlyingDataRole);

            if ((leftData.metaType() == peerAddressType) && (rightData.metaType() == peerAddressType))
            {
                const auto leftAddress = leftData.value<BitTorrent::PeerAddress>();
                const auto rightAddress = rightData.value<BitTorrent::PeerAddress>();
                if (leftAddress == rightAddress)
                    return 0;
                return (leftAddress < rightAddress) ? -1 : 1;
            }
            return m_naturalCompare(leftData.toString(), rightData.toString());
        }

    case PeerListWidget::CLIENT:
    case PeerListWidget::TORRENT:
        {
            const QString strL = left.data(UnderlyingDataRole).toString();
            const QString strR = right.data(UnderlyingDataRole).toString();
            return m_naturalCompare(strL, strR);
        }

    default:
        if (QSortFilterProxyModel::lessThan(left, right))
            return -1;
        return QSortFilterProxyModel::lessThan(right, left) ? 1 : 0;
    };
}

bool PeerListSortModel::lessThan(const QModelIndex &left, const QModelIndex &right) const
{
    Q_ASSERT(left.column() == right.column());

    const int result = compare(left, right);
    if (result == 0)
    {
        const int subResult = compare(left.sibling(left.row(), m_subSortColumn), right.sibling(right.row(), m_subSortColumn));
        // Qt inverses lessThan() result when ordered descending.
        // For sub-sorting we have to do it manually.
        // When both are ordered descending subResult must be double-inversed, which is the same as no inversion.
        const bool inverseSubResult = (m_lastSortOrder != m_subSortOrder); // exactly one is descending
        return (inverseSubResult ? (subResult > 0) : (subResult < 0));
    }

    return result < 0;
}
