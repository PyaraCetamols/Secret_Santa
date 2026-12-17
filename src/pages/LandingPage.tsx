import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { AtelierLanding } from '../components/landing/AtelierLanding';
import { WorkshopLanding } from '../components/landing/WorkshopLanding';
import { StorybookLanding } from '../components/landing/StorybookLanding';

export function LandingPage() {
  const { direction } = useDirection();

  return (
    <DirectionShell footerType="full">
      {direction === 'atelier' ? (
        <AtelierLanding />
      ) : direction === 'workshop' ? (
        <WorkshopLanding />
      ) : (
        <StorybookLanding />
      )}
    </DirectionShell>
  );
}
