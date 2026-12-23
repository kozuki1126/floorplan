import { Component, createRef, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface SceneErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface SceneErrorBoundaryState {
  error: Error | null;
}

export class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, SceneErrorBoundaryState> {
  state: SceneErrorBoundaryState = { error: null };
  private fallbackRef = createRef<HTMLDivElement>();

  static getDerivedStateFromError(error: Error): SceneErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D scene failed safely', error, info.componentStack);
    this.fallbackRef.current?.focus({ preventScroll: true });
  }

  componentDidUpdate(previousProps: SceneErrorBoundaryProps) {
    if (this.state.error && previousProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private retry = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div ref={this.fallbackRef} className="scene-error" role="alert" tabIndex={-1}>
        <AlertTriangle size={28} aria-hidden="true" />
        <div>
          <strong>3D表示を復旧できます</strong>
          <p>2D編集と保存内容は保護されています。再試行してシーンを再構築してください。</p>
        </div>
        <button type="button" className="secondary" onClick={this.retry}>
          <RotateCcw size={14} /> 3Dを再試行
        </button>
      </div>
    );
  }
}
