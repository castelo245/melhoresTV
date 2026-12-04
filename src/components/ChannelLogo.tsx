import React, { useState, useEffect } from 'react';
import { Tv } from 'lucide-react';

interface ChannelLogoProps {
  logo: string;
  name: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ChannelLogo: React.FC<ChannelLogoProps> = ({
  logo,
  name,
  initials,
  size = 'md',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [logo]);

  const sizeClasses = {
    sm: 'w-9 h-9 text-xs rounded-lg',
    md: 'w-14 h-14 text-sm rounded-xl',
    lg: 'w-16 h-16 text-base rounded-xl',
  }[size];

  if (!logo || hasError) {
    return (
      <div
        className={`${sizeClasses} bg-gradient-to-br from-[#1A202C] to-[#11151C] border border-[#262E3D] flex flex-col items-center justify-center shrink-0 select-none text-slate-200 font-display font-semibold tracking-wider shadow-inner`}
        title={name}
      >
        <span>{initials}</span>
        {size !== 'sm' && <Tv className="w-3 h-3 text-slate-500 mt-0.5" />}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} bg-[#161B24] border border-[#232A38] flex items-center justify-center p-2 shrink-0 overflow-hidden`}
    >
      <img
        src={logo}
        alt={`Logo do canal ${name}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
