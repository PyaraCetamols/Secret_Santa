import { MotionConfig } from 'motion/react';
import { AuthProvider } from './providers/AuthProvider';
import { DirectionProvider } from './providers/DirectionProvider';
import { AppRouter } from './router';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DirectionProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </DirectionProvider>
    </MotionConfig>
  );
}
