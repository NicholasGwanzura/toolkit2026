import { Suspense } from 'react';
import FieldToolkit from '@/components/FieldToolkit';

export default function FieldToolkitPage() {
    return (
        <Suspense fallback={null}>
            <FieldToolkit />
        </Suspense>
    );
}
