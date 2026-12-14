'use client';

import Link from 'next/link';
import TrainerLearningHub from '@/components/TrainerLearningHub';
import LMS from '@/components/LMS';
import LearnerDashboard from '@/components/LearnerDashboard';
import { AdminCourseLibrary } from '@/components/learn/AdminCourseLibrary';
import { useAuth } from '@/lib/auth';
import { isFieldWorkerRole } from '@/lib/field-worker';

export default function LearnPage() {
    const { user: session, isLoading } = useAuth();
    const isTrainer = session?.role === 'trainer' || session?.role === 'lecturer';
    const isAdmin = session?.role === 'org_admin';
    const managesTraining = isTrainer || isAdmin;
    const isLearner = session?.role === 'student' || isFieldWorkerRole(session?.role);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="h-8 w-8 border-2 border-[#D6D3D1] border-t-[#1C1917] rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#1C1917]">{isTrainer ? 'Training Sessions' : isAdmin ? 'Training Operations' : 'My Learning'}</h1>
                    <p className="text-[#78716C] mt-1">
                        {managesTraining
                            ? 'Schedule in-person sessions with a date, venue and fee'
                            : 'Continue your RAC safety, compliance, and certification courses'}
                    </p>
                    {isTrainer && (
                        <p className="mt-1 text-sm text-[#57534E]">
                            Online courses, with modules and exams, are in <Link href="/learn/manage" className="font-semibold text-[#B45309] underline">My Courses</Link>.
                        </p>
                    )}
                </div>
            </div>
            {managesTraining && session ? (
                <>
                    {isAdmin && <AdminCourseLibrary />}
                    <TrainerLearningHub session={session} />
                </>
            ) : (
                isLearner && session ? <LearnerDashboard session={session}><LMS /></LearnerDashboard> : null
            )}
        </div>
    );
}
