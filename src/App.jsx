import React, { useState, useMemo, useRef } from 'react';
import { Plus, Edit2, Trash2, Search, X, Save, AlignLeft, Upload, CheckCircle, AlertCircle } from 'lucide-react';

const initialData = [
  { id: "REQ-001", componente: "Facturación Electrónica", tipo: "Mejora", tema: "Identificar los reprocesos", situacion: "Actualmente existe un trabajo repetitivo para el área de soporte. El tiempo de atención dura aproximadamente 30 minutos", accion: "Se debe revisar con desarrollo este tema para buscar un mecanismo y poder solventar esto", historial: "Listar todos los reprocesos\n------ Aldo \nReproceso de Documentos SA (diarios - 2 a 3 casos)\nReproceso de Documentos por Caidas de Servicios ( 4 mensual)\nReproceso de Documentos por caída del SRI ( Bajo demanda - 2 veces al mes)\n----25/02/2026\nDeterminar las mejoras en desarrollo para que no ocacione una carga en soporte, se trabajará despues de los temas anteriores", responsable: "Carmen Bastidas", fecha: "2026-02-20", estado: "Pendiente" },
  { id: "REQ-002", componente: "Facturación Electrónica", tipo: "Incidencia", tema: "Control para procesar documentos con estados E1", situacion: "Se identificó que bajo la caida del MSMQ exisiteron documentos con estados E1 de tipo no reprocesable.", accion: "Se actualizó la tabla de errores colocando el código 991", historial: "* 23/02/2026\nSe debe crear un ticket para regularizar en QA Sipecom la acción realizada directamente en producción ( Carmen Bastidas)\n----\nRevisión de error de firma (Aldo Haz / Carmen Bastidas ) Hosting - 24/02/2026\n-25/02/2026\nSe continuará la revisión", responsable: "Rosa Tapia", fecha: "", estado: "Pendiente" }
];

const COMPONENTES_INICIALES = ["Facturación Electrónica", "Monitoreo Aplicación", "Monitoreo Servidores", "MTRA Server", "MTRA Cliente", "Saas Franquicias", "Neptuno", "Otros", "Farmacias"];
const TIPOS_INICIALES = ["Incidencia", "Mejora", "Tarea", "Mejora Difare"];
const ESTADOS = ["Pendiente", "En Desarrollo", "En Pruebas", "Desplegado", "Cerrado"];

export default function App() {
  const [data, setData] = useState(initialData);
  const [searchTerm, setSearchTerm] = useState('');

  // Estados de interfaz
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [expandedHistorial, setExpandedHistorial] = useState({});
  const [notification, setNotification] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    id: '', componente: COMPONENTES_INICIALES[0], tipo: TIPOS_INICIALES[0], tema: '', situacion: '', accion: '', historial: '', responsable: '', fecha: '', estado: ESTADOS[0]
  });

  // Listas desplegables dinámicas basadas en los datos actuales
  const componentesActivos = useMemo(() => {
    const setComponentes = new Set(COMPONENTES_INICIALES);
    data.forEach(item => { if (item.componente) setComponentes.add(item.componente); });
    return Array.from(setComponentes);
  }, [data]);

  const tiposActivos = useMemo(() => {
    const setTipos = new Set(TIPOS_INICIALES);
    data.forEach(item => { if (item.tipo) setTipos.add(item.tipo); });
    return Array.from(setTipos);
  }, [data]);

  const filteredData = useMemo(() => {
    return data.filter(item =>
      item.tema.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.responsable.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.componente.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const toggleHistorial = (id) => {
    setExpandedHistorial(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getMaxIdNumber = () => {
    return data.reduce((max, curr) => {
      const num = parseInt(curr.id.replace('REQ-', ''));
      return isNaN(num) ? max : (num > max ? num : max);
    }, 0);
  };

  const handleOpenModal = (item = null) => {
    if (item) {
      setFormData(item);
      setEditingId(item.id);
    } else {
      const maxIdNum = getMaxIdNumber();
      const nextId = `REQ-${String(maxIdNum + 1).padStart(3, '0')}`;
      setFormData({
        id: nextId, componente: componentesActivos[0], tipo: tiposActivos[0], tema: '', situacion: '', accion: '', historial: '', responsable: '', fecha: '', estado: ESTADOS[0]
      });
      setEditingId(null);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingId) {
      setData(data.map(item => item.id === editingId ? formData : item));
      showNotification('Registro actualizado exitosamente.');
    } else {
      setData([...data, formData]);
      showNotification('Registro creado exitosamente.');
    }
    handleCloseModal();
  };

  const confirmDelete = (id) => {
    setDeleteConfirmId(id);
  };

  const executeDelete = () => {
    if (deleteConfirmId) {
      setData(data.filter(item => item.id !== deleteConfirmId));
      showNotification('Registro eliminado.');
    }
    setDeleteConfirmId(null);
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);

    try {
      if (!window.XLSX) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const arrayBuffer = evt.target.result;
          const workbook = window.XLSX.read(arrayBuffer, { type: 'array' });

          let currentIdNum = getMaxIdNumber();
          const newRecords = [];

          workbook.SheetNames.forEach(sheetName => {
            const sheet = workbook.Sheets[sheetName];
            const jsonData = window.XLSX.utils.sheet_to_json(sheet, { defval: "" });

            jsonData.forEach(row => {
              if (!row['Tema'] && !row['tema']) return;

              currentIdNum++;
              const newId = `REQ-${String(currentIdNum).padStart(3, '0')}`;

              let rawEstado = String(row['Estado'] || row['estado'] || 'PENDIENTE').toUpperCase();
              let estadoMapped = "Pendiente";
              if (rawEstado.includes('CERRADO')) estadoMapped = "Cerrado";
              else if (rawEstado.includes('DESARROLLO')) estadoMapped = "En Desarrollo";
              else if (rawEstado.includes('PRUEBA')) estadoMapped = "En Pruebas";

              const situacionCombinada = [row['Problemática'], row['Situación actual'], row['Situacion actual']].filter(Boolean).join(' - ');

              newRecords.push({
                id: newId,
                componente: sheetName.trim(),
                tipo: row['Tipo de Mejora'] || row['Tipo de mejora'] || row['Tipo'] || 'Tarea',
                tema: String(row['Tema'] || row['tema'] || '').trim(),
                situacion: situacionCombinada,
                accion: String(row['Compromiso'] || row['accion'] || '').trim(),
                historial: String(row['Actividades a realizar'] || row['historial'] || '').trim(),
                responsable: String(row['Responsable'] || row['responsable'] || '').trim(),
                fecha: String(row['Fecha de compromiso'] || row['Fecha real'] || row['fecha'] || '').trim(),
                estado: estadoMapped
              });
            });
          });

          setData(prev => [...prev, ...newRecords]);
          showNotification(`Se procesaron y cargaron ${newRecords.length} registros desde el archivo.`);
        } catch (processError) {
          console.error(processError);
          showNotification('Error al interpretar el formato del archivo.', 'error');
        } finally {
          setIsUploading(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };

      reader.onerror = () => {
        showNotification('Error de lectura del archivo.', 'error');
        setIsUploading(false);
      };

      reader.readAsArrayBuffer(file);
    } catch (error) {
      console.error(error);
      showNotification('No se pudo cargar la librería necesaria para leer Excel.', 'error');
      setIsUploading(false);
    }
  };

  const getStatusColor = (estado) => {
    switch (estado) {
      case 'Pendiente': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'En Desarrollo': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'En Pruebas': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Desplegado': return 'bg-green-100 text-green-800 border-green-200';
      case 'Cerrado': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800">

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx, .xls, .csv"
        className="hidden"
      />

      {notification && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium animate-in fade-in slide-in-from-top-2 ${notification.type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
          <CheckCircle size={18} />
          {notification.message}
          <button onClick={() => setNotification(null)} className="ml-2 hover:opacity-75">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-6">

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Matriz de Requerimientos</h1>
            <p className="text-sm text-slate-500 mt-1">Gestión y seguimiento de actividades y configuraciones.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={triggerFileInput}
              disabled={isUploading}
              className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              <Upload size={18} />
              {isUploading ? 'Procesando...' : 'Cargar Archivo Excel'}
            </button>
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              <Plus size={18} />
              Nuevo Registro
            </button>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Buscar por ID, tema, responsable o componente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>
          <div className="ml-auto text-sm text-slate-500 font-medium">
            Total: {filteredData.length} registros
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Componente / Tipo</th>
                  <th className="px-4 py-3 font-semibold min-w-[300px]">Tema / Situación</th>
                  <th className="px-4 py-3 font-semibold">Responsable</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-900 align-top">{row.id}</td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-700">{row.componente}</span>
                        <span className="text-xs text-slate-500">{row.tipo}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-normal align-top">
                      <div className="font-medium text-slate-800">{row.tema}</div>
                      <div className="text-xs text-slate-500 mt-1">{row.situacion}</div>

                      {row.historial && (
                        <div className="mt-2">
                          <button
                            onClick={() => toggleHistorial(row.id)}
                            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            <AlignLeft size={14} />
                            {expandedHistorial[row.id] ? 'Ocultar Historial' : 'Ver Historial'}
                          </button>
                          {expandedHistorial[row.id] && (
                            <div className="mt-2 p-2 bg-slate-100 rounded text-xs text-slate-700 whitespace-pre-wrap font-mono">
                              {row.historial}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="flex flex-col">
                        <span>{row.responsable}</span>
                        {row.fecha && <span className="text-xs text-slate-500 mt-1">Límite: {row.fecha}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusColor(row.estado)}`}>
                        {row.estado}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenModal(row)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => confirmDelete(row.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-500">
                      No se encontraron registros que coincidan con la búsqueda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">
                {editingId ? 'Editar Requerimiento' : 'Nuevo Requerimiento'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">ID Requerimiento</label>
                  <input
                    type="text" name="id" value={formData.id} onChange={handleChange} required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50"
                    readOnly={!!editingId}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Estado</label>
                  <select
                    name="estado" value={formData.estado} onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  >
                    {ESTADOS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Componente</label>
                  <input
                    type="text" name="componente" value={formData.componente} onChange={handleChange} required list="componentes-list"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                  <datalist id="componentes-list">
                    {componentesActivos.map(opt => <option key={opt} value={opt} />)}
                  </datalist>
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Tipo</label>
                  <input
                    type="text" name="tipo" value={formData.tipo} onChange={handleChange} required list="tipos-list"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                  <datalist id="tipos-list">
                    {tiposActivos.map(opt => <option key={opt} value={opt} />)}
                  </datalist>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">Tema</label>
                  <input
                    type="text" name="tema" value={formData.tema} onChange={handleChange} required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">Situación Actual</label>
                  <textarea
                    name="situacion" value={formData.situacion} onChange={handleChange} rows="2"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">Acción Requerida</label>
                  <textarea
                    name="accion" value={formData.accion} onChange={handleChange} rows="2"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700">Historial / Bitácora</label>
                  <textarea
                    name="historial" value={formData.historial} onChange={handleChange} rows="4"
                    placeholder="Registro de fechas y avances..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none font-mono text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Responsable Asignado</label>
                  <input
                    type="text" name="responsable" value={formData.responsable} onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-slate-700">Fecha Límite</label>
                  <input
                    type="text" name="fecha" value={formData.fecha} onChange={handleChange}
                    placeholder="DD/MM/YYYY o YYYY-MM-DD"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>

              </div>

              <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  <Save size={18} />
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm border border-slate-200 p-6 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-2">Eliminar registro</h3>
            <p className="text-sm text-slate-500 mb-6">
              ¿Está seguro de que desea eliminar este registro? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={executeDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}