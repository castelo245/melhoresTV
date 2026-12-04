import React from 'react';
import { Heart, Play } from 'lucide-react';
import { Channel } from '../types/channel';
import { ChannelLogo } from './ChannelLogo';

interface ChannelCardProps {
  channel: Channel;
  isSelected: boolean;
  isFavorite: boolean;
  onSelect: (channel: Channel) => void;
  onToggleFavorite: (channel: Channel, e: React.MouseEvent) => void;
}

export const ChannelCard: React.FC<ChannelCardProps> = React.memo(
  ({ channel, isSelected, isFavorite, onSelect, onToggleFavorite }) => {
    return (
      <div
        onClick={() => onSelect(channel)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(channel);
          }
        }}
        className={`group relative flex flex-col justify-between p-4 rounded-xl border transition-all duration-150 cursor-pointer select-none ${
          isSelected
            ? 'bg-[#171D2B] border-[#E11D48] ring-1 ring-[#E11D48]/40'
            : 'bg-[#11151E] border-[#1D2331] hover:bg-[#161B27] hover:border-[#2C3548]'
        }`}
      >
        {/* Top Row: Logo + Favorite Button */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <ChannelLogo
            logo={channel.logo}
            name={channel.name}
            initials={channel.initials}
            size="md"
          />

          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-bold tracking-wider uppercase whitespace-nowrap shrink-0">
              AO VIVO
            </span>

            <button
              type="button"
              onClick={(e) => onToggleFavorite(channel, e)}
              aria-label={
                isFavorite
                  ? `Remover ${channel.name} dos favoritos`
                  : `Adicionar ${channel.name} aos favoritos`
              }
              className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? 'text-[#F43F5E] bg-[#F43F5E]/10 hover:bg-[#F43F5E]/20'
                  : 'text-slate-400 hover:text-white hover:bg-[#1E2534]'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Bottom Row: Channel Title & Country · Category Metadata */}
        <div>
          <h3 className="text-sm font-display font-semibold text-slate-100 group-hover:text-white truncate mb-1">
            {channel.name}
          </h3>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="text-slate-300 font-medium truncate">
                {channel.country}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500 truncate">{channel.group}</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 group-hover:text-[#F43F5E] transition-colors shrink-0">
              <Play className="w-3 h-3 fill-current" />
              Assistir
            </span>
          </div>
        </div>
      </div>
    );
  }
);
