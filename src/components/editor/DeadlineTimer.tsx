import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

interface DeadlineTimerProps {
    deadline: string; // ISO deadline
    assignedAt: string; // ISO when assigned (for total duration calc)
    className?: string;
}

export function DeadlineTimer({ deadline, assignedAt, className }: DeadlineTimerProps) {
    const [timeLeft, setTimeLeft] = useState<{
        hours: number;
        minutes: number;
        seconds: number;
        isExpired: boolean;
        progress: number; // 0 to 100
    } | null>(null);

    useEffect(() => {
        const calculateTime = () => {
            const now = new Date().getTime();
            const end = new Date(deadline).getTime();
            const start = new Date(assignedAt).getTime();
            const totalDuration = end - start;
            const remaining = end - now;

            if (remaining <= 0) {
                setTimeLeft({
                    hours: 0,
                    minutes: 0,
                    seconds: 0,
                    isExpired: true,
                    progress: 0
                });
                return;
            }

            const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)); // Ignoring days for now as req said hours
            const totalHours = Math.floor(remaining / (1000 * 60 * 60)); // Absolute total hours
            const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((remaining % (1000 * 60)) / 1000);

            let progress = (remaining / totalDuration) * 100;
            if (progress > 100) progress = 100;
            if (progress < 0) progress = 0;

            setTimeLeft({
                hours: totalHours,
                minutes,
                seconds,
                isExpired: false,
                progress
            });
        };

        calculateTime();
        const interval = setInterval(calculateTime, 1000);
        return () => clearInterval(interval);
    }, [deadline, assignedAt]);

    if (!timeLeft) return null;

    // Color Logic: 
    // Green > 66%
    // Blue > 33% ?? (Req said Green first 30% time.. wait "green for first 30% time")
    // Wait, first 30% of DURATION usually means Start -> 30%. That's usually "safe/early".
    // Or "remaining time"?
    // "green for first 30% time, blue for next 30% and red for next 40% time"
    // Assuming this refers to ELAPSED time? Or REMAINING?
    // Usually Green = plenty of time left (early phase). Red = urgent (late phase).
    // So: 
    // Remaining 100% -> 70% (First 30% elapsed): Green
    // Remaining 70% -> 30% (Next 40%? or 30?): Blue
    // Remaining 30% -> 0% : Red

    // Let's use Remaining % (progress)
    // 100 to 70: Green
    // 70 to 40: Blue
    // 40 to 0: Red

    let colorClass = "text-red-600 bg-red-50 border-red-200";
    if (timeLeft.progress > 70) colorClass = "text-green-600 bg-green-50 border-green-200";
    else if (timeLeft.progress > 30) colorClass = "text-blue-600 bg-blue-50 border-blue-200";

    return (
        <div className={cn("flex items-center gap-2", className)}>
            <div className="flex flex-col items-end">
                <div className={cn("text-xs font-mono font-bold px-2 py-0.5 rounded border flex items-center gap-1", colorClass)}>
                    <Clock className="w-3 h-3" />
                    {timeLeft.isExpired ? (
                        <span>EXPIRED</span>
                    ) : (
                        <span>
                            {String(timeLeft.hours).padStart(2, '0')}:
                            {String(timeLeft.minutes).padStart(2, '0')}:
                            {String(timeLeft.seconds).padStart(2, '0')}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
