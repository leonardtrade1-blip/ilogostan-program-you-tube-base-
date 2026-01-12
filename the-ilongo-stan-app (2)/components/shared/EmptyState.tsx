import React from 'react';
import { DocumentSearchIcon } from '../Icons';

const EmptyState: React.FC<{ title: string; message: string }> = ({ title, message }) => {
    return (
        <div className="text-center p-10 panel-glass rounded-lg animate-fade-in-down">
            <div className="flex justify-center items-center mb-4">
                <DocumentSearchIcon className="h-16 w-16 text-brand-cyan/30" />
            </div>
            <h2 className="text-2xl font-bold text-gray-400">{title}</h2>
            <p className="mt-2 text-gray-500">{message}</p>
        </div>
    );
};

export default EmptyState;
