import React from 'react';
import {
  Apple,
  BookOpen,
  Coins,
  Droplets,
  Dumbbell,
  Footprints,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  Home,
  Moon,
  PenLine,
  PhoneCall,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sunrise,
  Timer,
  Wind,
  WineOff,
} from 'lucide-react';

interface AppIconProps {
  name: string;
  className?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({ name, className = 'w-5 h-5' }) => {
  switch (name) {
    case 'ShieldCheck':
      return <ShieldCheck className={className} />;
    case 'WineOff':
      return <WineOff className={className} />;
    case 'Wind':
      return <Wind className={className} />;
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'SmartphoneOff':
    case 'Timer':
      return <Timer className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'Apple':
      return <Apple className={className} />;
    case 'Coins':
      return <Coins className={className} />;
    case 'Sunrise':
      return <Sunrise className={className} />;
    case 'Droplets':
      return <Droplets className={className} />;
    case 'Dumbbell':
      return <Dumbbell className={className} />;
    case 'Moon':
      return <Moon className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'HeartHandshake':
      return <HeartHandshake className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Footprints':
      return <Footprints className={className} />;
    case 'PhoneCall':
      return <PhoneCall className={className} />;
    case 'PenLine':
      return <PenLine className={className} />;
    default:
      return <Shield className={className} />;
  }
};
