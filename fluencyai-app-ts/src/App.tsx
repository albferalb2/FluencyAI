import { useState, useEffect } from 'react'
    import'bootstrap/dist/js/bootstrap.bundle.min.js'

function App() {
  const [activeTab, setActiveTab] = useState<'hablar' | 'vocabulario' | 'progreso'>('hablar')

  

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <nav className="navbar navbar-dark bg-primary shadow">
        <div className="container">
          <span className="navbar-brand mb-0 h1 fs-3">
            🚀 Fluency AI
          </span>
          <span className="navbar-text text-light">
            Aprendizaje de idiomas con IA
          </span>
        </div>
      </nav>

      {/* Navegación */}
      <div className="container mt-4">
        <ul className="nav nav-pills nav-fill">
          <li className="nav-item">
            <button 
              className={`nav-link ${activeTab === 'hablar' ? 'active' : ''}`}
              onClick={() => setActiveTab('hablar')}
            >
              💬 Hablar con IA
            </button>
          </li>
          <li className="nav-item">
            <button 
              className={`nav-link ${activeTab === 'vocabulario' ? 'active' : ''}`}
              onClick={() => setActiveTab('vocabulario')}
            >
              📚 Vocabulario
            </button>
          </li>
          <li className="nav-item">
            <button 
              className={`nav-link ${activeTab === 'progreso' ? 'active' : ''}`}
              onClick={() => setActiveTab('progreso')}
            >
              📊 Progreso
            </button>
          </li>
        </ul>

        {/* Contenido de las pestañas */}
        <div className="mt-4">
          {activeTab === 'hablar' && (
            <div className="row">
              <div className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-header bg-info text-white">
                    <h5 className="card-title mb-0">👨‍🏫 Modo Tutor</h5>
                  </div>
                  <div className="card-body">
                    <p className="card-text">Practica con un tutor de IA que se adapta a tu nivel</p>
                    <select className="form-select mb-3">
                      <option>Selecciona tu nivel</option>
                      <option>Principiante (A1)</option>
                      <option>Intermedio (B1)</option>
                      <option>Avanzado (C1)</option>
                    </select>
                    <button className="btn btn-info w-100">Comenzar Lección</button>
                  </div>
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-header bg-success text-white">
                    <h5 className="card-title mb-0">🎯 Modo Libre</h5>
                  </div>
                  <div className="card-body">
                    <p className="card-text">Conversa libremente sobre cualquier tema</p>
                    <div className="input-group mb-3">
                      <input 
                        type="text" 
                        className="form-control" 
                        placeholder="Escribe tu mensaje..."
                      />
                      <button className="btn btn-success">Enviar</button>
                    </div>
                    <button className="btn btn-outline-success w-100">Iniciar Conversación</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vocabulario' && ( 
            <div className="row">
              <div className="col-md-8">
                <div className="card">
                  <div className="card-header bg-warning text-dark">
                    <h5 className="card-title mb-0">📖 Mi Vocabulario</h5>
                  </div>
                  <div className="card-body">
                    <div className="d-flex gap-2 mb-3 flex-wrap">
                      <input 
                        type="text" 
                        className="form-control flex-grow-1" 
                        placeholder="Añadir nueva palabra..."
                        style={{minWidth: '200px'}}
                      />
                      <button className="btn btn-primary">➕ Añadir</button>
                      <button className="btn btn-outline-info">
                        🎲 20 Palabras Relacionadas
                      </button>
                    </div>
                    <div className="list-group">
                      <div className="list-group-item d-flex justify-content-between align-items-center">
                        Hola
                        <span className="badge bg-primary rounded-pill">Español</span>
                      </div>
                      <div className="list-group-item d-flex justify-content-between align-items-center">
                        Hello
                        <span className="badge bg-success rounded-pill">Inglés</span>
                      </div>
                      <div className="list-group-item d-flex justify-content-between align-items-center">
                        你好 (Nǐ hǎo)
                        <span className="badge bg-danger rounded-pill">Chino</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card">
                  <div className="card-header bg-secondary text-white">
                    <h5 className="card-title mb-0">📈 Estadísticas</h5>
                  </div>
                  <div className="card-body text-center">
                    <h3 className="text-primary">15</h3>
                    <p className="text-muted">Palabras aprendidas</p>
                    <h3 className="text-success">3</h3>
                    <p className="text-muted">Idiomas activos</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'progreso' && (
            <div className="row">
              <div className="col-md-4 mb-3">
                <div className="card text-center bg-light">
                  <div className="card-body">
                    <h1 className="display-4 text-warning">🔥</h1>
                    <h3 className="text-dark">7 días</h3>
                    <p className="text-muted">Racha actual</p>
                  </div>
                </div>
              </div>
              <div className="col-md-4 mb-3">
                <div className="card text-center bg-light">
                  <div className="card-body">
                    <h1 className="display-4 text-info">⏱️</h1>
                    <h3 className="text-dark">45 min</h3>
                    <p className="text-muted">Tiempo practicado</p>
                  </div>
                </div>
              </div>
              <div className="col-md-4 mb-3">
                <div className="card text-center bg-light">
                  <div className="card-body">
                    <h1 className="display-4 text-success">🎯</h1>
                    <h3 className="text-dark">82%</h3>
                    <p className="text-muted">Progreso general</p>
                  </div>
                </div>
              </div>
              
              <div className="col-12">
                <div className="card">
                  <div className="card-header bg-dark text-white">
                    <h5 className="card-title mb-0">🌍 Progreso por Idioma</h5>
                  </div>
                  <div className="card-body">
                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <span>Chino</span>
                        <span>60%</span>
                      </div>
                      <div className="progress" style={{height: '20px'}}>
                        <div className="progress-bar bg-success" style={{width: '60%'}}></div>
                      </div>
                    </div>
                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <span>Inglés</span>
                        <span>30%</span>
                      </div>
                      <div className="progress" style={{height: '20px'}}>
                        <div className="progress-bar bg-info" style={{width: '30%'}}></div>
                      </div>
                    </div>
                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <span>Valenciano</span>
                        <span>10%</span>
                      </div>
                      <div className="progress" style={{height: '20px'}}>
                        <div className="progress-bar bg-warning" style={{width: '10%'}}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App