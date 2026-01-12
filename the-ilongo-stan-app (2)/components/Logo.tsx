
import React from 'react';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className }) => (
  <svg viewBox="0 0 512 512" className={className} xmlns="http://www.w3.org/2000/svg">
    <rect width="512" height="512" fill="#26333e" rx="64"/>
    <path d="M200 100h70a10 10 0 0 1 10 10v250h-80V110a10 10 0 0 1 10-10zM300 100h20a5 5 0 0 1 5 5v255h-30V105a5 5 0 0 1 5-5z" fill="none" stroke="#f2eee3" stroke-width="4"/>
    <path d="M210 160h10v10h-10zM225 160h10v10h-10zM240 160h10v10h-10zM255 160h10v10h-10zM210 180h10v10h-10zM225 180h10v10h-10zM240 180h10v10h-10zM255 180h10v10h-10zM210 200h10v10h-10zM225 200h10v10h-10zM240 200h10v10h-10zM255 200h10v10h-10zM210 220h10v10h-10zM225 220h10v10h-10zM240 220h10v10h-10zM255 220h10v10h-10zM210 240h10v10h-10zM225 240h10v10h-10zM240 240h10v10h-10zM255 240h10v10h-10zM210 260h10v10h-10zM225 260h10v10h-10zM240 260h10v10h-10zM255 260h10v10h-10zM210 280h10v10h-10zM225 280h10v10h-10zM240 280h10v10h-10zM255 280h10v10h-10zM210 300h10v10h-10zM225 300h10v10h-10zM240 300h10v10h-10zM255 300h10v10h-10z" fill="#f2eee3"/>
    <path d="M305 120h15M305 140h15M305 160h15M305 180h15M305 200h15M305 220h15M305 240h15M305 260h15" stroke="#f2eee3" stroke-width="2"/>
    <path d="M170 360h172v10H170z" fill="#f2eee3"/>
  </svg>
);

export default Logo;
