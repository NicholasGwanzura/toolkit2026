'use client';

import { WifiOff } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useFieldImageQueue, useInstallationQueue } from '@/lib/field-queues';
import { useGasLogQueue } from '@/lib/gas-log-queue';
import { useIncidentQueue } from '@/lib/incident-queue';
import { isFieldWorkerRole } from '@/lib/field-worker';
import { useOnlineStatus } from '@/lib/useOnlineStatus';

/**
 * Mounted once for the whole app. It sends records waiting on this device as soon as the app loads
 * with a connection, and says what is happening while there is none.
 */
export function OfflineBanner() {
    const isOnline = useOnlineStatus();
    const { user } = useAuth();
    const fieldUserId = user && isFieldWorkerRole(user.role) ? user.id : undefined;
    const gas = useGasLogQueue(fieldUserId);
    const installations = useInstallationQueue(fieldUserId);
    const photos = useFieldImageQueue(fieldUserId);
    const incidents = useIncidentQueue(user?.id);

    if (isOnline) return null;

    const waiting = gas.queue.length + installations.items.length + photos.items.length + incidents.items.length;

    return (
        <div role="status" className="pointer-events-none fixed bottom-3 left-3 right-20 z-[55] flex justify-center lg:left-[17rem]">
            <p className="flex items-center gap-2 rounded-xl bg-[#1C1917] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
                <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                    You are offline.{' '}
                    {user
                        ? `Gas logs, installations, photos and incident reports are saved on this device${waiting ? ` (${waiting} waiting to send)` : ''}. Other changes need a connection.`
                        : 'Changes need a connection.'}
                </span>
            </p>
        </div>
    );
}
