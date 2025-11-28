import React from 'react';
import './LiquidBackground.css';

export const LiquidBackground: React.FC = () => {
  return (
    <div className="liquid-background">
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>
      <div className="blob blob-3"></div>
      <div className="blob blob-4"></div>
      <div className="blur-overlay"></div>
    </div>
  );
};

