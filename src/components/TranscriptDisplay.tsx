import React from 'react';

interface TranscriptDisplayProps {
  transcript: string;
  isActive: boolean;
}

export const TranscriptDisplay: React.FC<TranscriptDisplayProps> = ({ transcript, isActive }) => {
  if (!transcript) return null;

  return (
    <div className="flex flex-col items-center">
      {/* Chat bubble tail pointing up to the breathing circle */}
      <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-b-[12px] border-l-transparent border-r-transparent border-b-white mb-[-1px] z-10"></div>
      
      {/* Chat bubble */}
      <div className={`
        relative max-w-md p-4 rounded-2xl shadow-lg transition-all duration-300 animate-fade-in
        ${isActive 
          ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200' 
          : 'bg-white border border-gray-200'
        }
      `}>
        <p className="text-gray-800 text-base leading-relaxed">
          "{transcript}"
        </p>
        
        {/* Subtle glow effect when active */}
        {isActive && (
          <div className="absolute inset-0 rounded-2xl bg-blue-400/10 animate-pulse -z-10"></div>
        )}
      </div>
    </div>
  );
};
