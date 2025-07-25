import { AxisBottom, AxisLeft, AxisRight } from '@visx/axis';
import { ScaleTime, ScaleLinear } from 'd3-scale';

interface BaseAxisProps {
  stroke?: string;
  tickStroke?: string;
  tickLabelProps?: object;
  label?: string;
  labelProps?: object;
}

interface TimeAxisProps extends BaseAxisProps {
  scale: ScaleTime<number, number, never>;
  top: number;
  numTicks?: number;
}

interface LeftAxisProps extends BaseAxisProps {
  scale: ScaleLinear<number, number, never>;
  color?: string;
}

interface RightAxisProps extends BaseAxisProps {
  scale: ScaleLinear<number, number, never>;
  left: number;
  color?: string;
}

export const TimeAxis: React.FC<TimeAxisProps> = ({
  scale,
  top,
  numTicks = 6,
  stroke = "hsl(var(--border))",
  tickStroke = "hsl(var(--border))",
  ...props
}) => {
  return (
    <AxisBottom
      top={top}
      scale={scale}
      stroke={stroke}
      tickStroke={tickStroke}
      tickLabelProps={{
        fill: 'hsl(var(--muted-foreground))',
        fontSize: 8,
        textAnchor: 'middle',
        ...props.tickLabelProps,
      }}
      numTicks={numTicks}
      tickFormat={(value) => {
        // @ts-expect-error - mock data
        const date = value instanceof Date ? value : new Date(value.valueOf());
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }}
      {...props}
    />
  );
};

export const LeftAxis: React.FC<LeftAxisProps> = ({
  scale,
  color,
  stroke = "hsl(var(--border))",
  tickStroke = "hsl(var(--border))",
  ...props
}) => {
  const tickColor = color || 'hsl(var(--muted-foreground))';
  const labelColor = color || 'hsl(var(--muted-foreground))';

  return (
    <AxisLeft
      scale={scale}
      stroke={stroke}
      tickStroke={tickStroke}
      tickLabelProps={{
        fill: tickColor,
        fontSize: 8,
        textAnchor: 'end',
        dy: '0.33em',
        ...props.tickLabelProps,
      }}
      labelProps={{
        fill: labelColor,
        fontSize: 8,
        textAnchor: 'middle',
        ...props.labelProps,
      }}
      {...props}
    />
  );
};

export const RightAxis: React.FC<RightAxisProps> = ({
  scale,
  left,
  color,
  stroke = "hsl(var(--border))",
  tickStroke = "hsl(var(--border))",
  ...props
}) => {
  const tickColor = color || 'hsl(var(--muted-foreground))';
  const labelColor = color || 'hsl(var(--muted-foreground))';

  return (
    <AxisRight
      scale={scale}
      left={left}
      stroke={stroke}
      tickStroke={tickStroke}
      tickLabelProps={{
        fill: tickColor,
        fontSize: 8,
        textAnchor: 'start',
        dy: '0.33em',
        ...props.tickLabelProps,
      }}
      labelProps={{
        fill: labelColor,
        fontSize: 8,
        textAnchor: 'middle',
        ...props.labelProps,
      }}
      {...props}
    />
  );
}; 