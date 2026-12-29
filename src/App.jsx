import { Component } from "react";
import ScrollStory from "./components/ScrollStory";
import Metrics from "./components/Metrics";
import Specifications from "./components/Specs";
import Architecture from "./components/Architecture";
import TechStack from "./components/TechStack";
import ProjectPurpose from "./components/ProjectPurpose";
import Footer from "./components/Footer";
import Nav from "./components/Nav";
import { useDeviceProfile } from "./hooks/useDeviceProfile";

/**
 * Cortafuegos de errores: si un componente falla, el resto de la página sigue
 * funcionando. Sin esto, un fallo en la escena 3D dejaría la web en blanco.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Error en la interfaz:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container mx-auto px-6 py-20 text-center">
          <h2 className="mb-3 text-2xl font-bold text-slate-50">
            Algo no ha salido bien
          </h2>
          <p className="text-slate-400">
            El resto de la página sigue disponible.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-lg border border-white/20 px-5 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-white/5"
          >
            Recargar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const quality = useDeviceProfile();

  return (
    <ErrorBoundary>
      <div className="min-h-screen">
        <Nav />
        <ScrollStory quality={quality} />
        <Metrics />
        <Specifications />
        <Architecture />
        <TechStack />
        <ProjectPurpose />
        <Footer />
      </div>
    </ErrorBoundary>
  );
}

export default App;
