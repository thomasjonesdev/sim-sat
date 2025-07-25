import React from 'react';
import { 
  IconWorldCheck, 
  IconGlobe, 
  IconRotate,
  IconTarget
} from '@tabler/icons-react';

export interface OrbitalDataField {
  key: string;
  label: string;
  unit?: string;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
  badgeClassName?: string;
}

export interface OrbitalSectionConfig {
  title: string;
  icon: React.ComponentType<any>;
  fields: OrbitalDataField[];
}

export const orbitalParametersConfig: OrbitalSectionConfig = {
  title: 'ORBITAL PARAMETERS',
  icon: IconWorldCheck,
  fields: [
    { key: 'inclination', label: 'Inclination', unit: '°' },
    { key: 'eccentricity', label: 'Eccentricity' },
    { key: 'period', label: 'Period' },
    { key: 'meanMotion', label: 'Mean Motion', unit: 'rev/day' },
    { key: 'perigee', label: 'Perigee', unit: 'km' },
    { key: 'apogee', label: 'Apogee', unit: 'km' },
    { key: 'semiMajorAxis', label: 'Semi-Major Axis', unit: 'km' },
    { key: 'rightAscension', label: 'Right Ascension', unit: '°' }
  ]
};

export const anomalyAnglesConfig: OrbitalSectionConfig = {
  title: 'ANOMALY ANGLES',
  icon: IconRotate,
  fields: [
    { 
      key: 'trueAnomaly', 
      label: 'True Anomaly', 
      unit: '°',
      badgeVariant: 'outline',
      badgeClassName: 'border-primary text-primary'
    },
    { 
      key: 'eccentricAnomaly', 
      label: 'Eccentric Anomaly', 
      unit: '°',
      badgeVariant: 'outline',
      badgeClassName: 'border-border text-foreground'
    },
    { 
      key: 'meanAnomaly', 
      label: 'Mean Anomaly', 
      unit: '°',
      badgeVariant: 'outline',
      badgeClassName: 'border-border text-foreground'
    }
  ]
};

export const currentPositionConfig: OrbitalSectionConfig = {
  title: 'CURRENT POSITION',
  icon: IconGlobe,
  fields: [
    { 
      key: 'latitude', 
      label: 'Latitude', 
      unit: '°',
      badgeVariant: 'outline',
      badgeClassName: 'border-border text-foreground'
    },
    { 
      key: 'longitude', 
      label: 'Longitude', 
      unit: '°',
      badgeVariant: 'outline',
      badgeClassName: 'border-border text-foreground'
    },
    { 
      key: 'altitude', 
      label: 'Altitude', 
      unit: 'km',
      badgeVariant: 'outline',
      badgeClassName: 'border-border text-foreground'
    },
    { 
      key: 'velocity', 
      label: 'Velocity', 
      unit: 'km/h',
      badgeVariant: 'outline',
      badgeClassName: 'border-border text-foreground'
    }
  ]
};

export const systemFailuresConfig = {
  title: 'SYSTEM FAILURES',
  icon: IconTarget
};

export const defaultOrbitalOptions = {
  altitudeUnit: 'km' as const,
  velocityUnit: 'km/h' as const,
  precision: {
    inclination: 4,
    eccentricity: 6,
    angles: 4,
    position: 4,
    altitude: 1,
    velocity: 2
  }
}; 