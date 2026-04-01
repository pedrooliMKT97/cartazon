import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue } from 'motion/react';
import { UploadCloud, FileSpreadsheet, CheckCircle2, ChevronRight, Image as ImageIcon, Download, Settings2, Sparkles, Palette, LayoutTemplate, Store, Move, Minus, Plus, AlignLeft, AlignCenter, AlignRight, Save, Upload, Bold, Italic, Underline, ZoomIn, ZoomOut, Maximize, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { cn } from '@/lib/utils';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import { db, User, idb } from '@/lib/store';

type Mode = 'batch' | 'manual';
type Layout = 'portrait' | 'landscape';

type ElementState = {
  scale: number;
  alignX: 'left' | 'center' | 'right';
  alignY: 'top' | 'center' | 'bottom';
  x: number;
  y: number;
  isBold?: boolean;
  isItalic?: boolean;
  isUnderline?: boolean;
  width?: number;
  height?: number;
  color?: string;
  bgColor?: string;
  borderColor?: string;
};

const defaultElementsState: Record<string, ElementState> = {
  productName: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#000000' },
  subtitle: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#666666' },
  customText: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#000000' },
  oldPrice: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#000000' },
  priceBox: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, width: 300, height: 200, bgColor: '#E53E3E', borderColor: '#ECC94B' },
  pricePrefix: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#FFFFFF' },
  priceValue: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#FFFFFF' },
  footer: { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0, isBold: false, isItalic: false, isUnderline: false, color: '#000000', borderColor: '#ECC94B' },
};

export function Generate({ presetToLoad, onPresetLoaded, user }: { presetToLoad?: string | null, onPresetLoaded?: () => void, user?: User | null }) {
  const [mode, setMode] = useState<Mode>('manual');
  
  // Batch State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchInputMode, setBatchInputMode] = useState<'upload' | 'manual'>('upload');
  const [manualBatchData, setManualBatchData] = useState<string[][]>([['', '', '', '', '', '', '']]);
  const [parsedBatchRows, setParsedBatchRows] = useState<any[][]>([]);
  const [batchSelectedPreset, setBatchSelectedPreset] = useState<string>('');
  const [batchSelectedStore, setBatchSelectedStore] = useState<string>('all');

  // Manual State
  const [elements, setElements] = useState<Record<string, ElementState>>(defaultElementsState);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [manualData, setManualData] = useState({
    productName: 'Cerveja Heineken Long Neck 330ml',
    subtitle: 'Lata 350ml',
    customText: 'Texto Adicional',
    oldPrice: '6,99',
    newPrice: '4,99',
    limit: 'Máximo de 12 UNID. por cliente',
    validUntil: 'Válido até 30/10/2026',
    bannerUrl: '',
  });
  const [posterSettings, setPosterSettings] = useState({
    bgColor: '#FFFFFF',
    bgImage: '',
    bannerBorderColor: '#E53E3E',
    showSubtitle: false,
    showCustomText: false,
    isMega10: false,
  });
  const [layout, setLayout] = useState<Layout>('portrait');
  const [isDownloading, setIsDownloading] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [queue, setQueue] = useState<{name: string, dataUrl: string}[]>([]);
  
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [savedPresets, setSavedPresets] = useState<Record<string, any>>({});

  const [globalBanners, setGlobalBanners] = useState<any[]>([]);

  useEffect(() => {
    idb.getBanners().then(setGlobalBanners);
    
    const migratePresets = async () => {
      try {
        const loaded = localStorage.getItem('cartazPresetsObj');
        if (loaded) {
          const parsed = JSON.parse(loaded);
          for (const [name, data] of Object.entries(parsed)) {
            await idb.savePreset(name, data);
          }
          localStorage.removeItem('cartazPresetsObj');
        }
      } catch (e) {
        console.error("Error migrating presets:", e);
      }
    };

    migratePresets().then(() => {
      idb.getPresets().then(parsed => {
        setSavedPresets(parsed);
        
        // Check if we need to load a preset from props
        if (presetToLoad && parsed[presetToLoad]) {
          const preset = parsed[presetToLoad];
          setManualData(preset.manualData);
          if (preset.posterSettings) setPosterSettings(preset.posterSettings);
          setLayout(preset.layout);
          setElements(preset.elements || defaultElementsState);
          if (onPresetLoaded) onPresetLoaded();
        }
      }).catch(e => console.error("Error loading presets:", e));
    });
  }, [presetToLoad, onPresetLoaded]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  // Batch Handlers
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const processFile = async (fileToProcess: File) => {
    setFile(fileToProcess);
    try {
      const data = await fileToProcess.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      setParsedBatchRows(jsonData.slice(1).filter(row => row.length > 0));
      setStep(2);
    } catch (error) {
      console.error("Error reading file:", error);
      alert("Erro ao ler o arquivo.");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };
  const handleProcess = async () => {
    if (parsedBatchRows.length === 0 || !posterRef.current) return;
    setIsProcessing(true);
    setSelectedId(null);
    
    // Load selected preset if any
    if (batchSelectedPreset && savedPresets[batchSelectedPreset]) {
      const preset = savedPresets[batchSelectedPreset];
      setManualData(preset.manualData);
      if (preset.posterSettings) setPosterSettings(preset.posterSettings);
      setLayout(preset.layout);
      setElements(preset.elements || defaultElementsState);
    }
    
    try {
      const zip = new JSZip();
      let firstImageBase64 = '';
      
      const allPdf = new jsPDF({
        orientation: layout,
        unit: 'mm',
        format: 'a4',
      });
      
      for (let i = 0; i < parsedBatchRows.length; i++) {
        const row = parsedBatchRows[i];
        const [productName, subtitle, customText, oldPrice, newPrice, limit, validUntil] = row;
        
        // Update state
        setManualData(prev => ({
          ...prev,
          productName: productName?.toString() || '',
          subtitle: subtitle?.toString() || '',
          customText: customText?.toString() || '',
          oldPrice: oldPrice?.toString() || '',
          newPrice: newPrice?.toString() || '',
          limit: limit?.toString() || '',
          validUntil: validUntil?.toString() || ''
        }));
        
        // Wait for React to render the new state and AutoResizeText to adjust
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Capture the poster
        const element = posterRef.current;
        const dataUrl = await toJpeg(element, {
          quality: 1.0,
          pixelRatio: 4,
          backgroundColor: '#FFFFFF',
          style: { transform: 'none', transformOrigin: 'top left', margin: '0' }
        });
        
        const pdf = new jsPDF({
          orientation: layout,
          unit: 'mm',
          format: 'a4',
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        const pdfBlob = pdf.output('blob');
        
        // Add to ZIP
        const safeProductName = (productName?.toString() || `produto-${i}`).replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toUpperCase();
        const fileName = `${safeProductName}.pdf`;
        zip.file(fileName, pdfBlob);
        
        if (i > 0) {
          allPdf.addPage();
        }
        allPdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        
        if (i === 0) {
          firstImageBase64 = dataUrl;
        }
      }
      
      const allPdfBlob = allPdf.output('blob');
      zip.file('#ofertapack.pdf', allPdfBlob);
      
      // Generate ZIP and trigger download
      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, 'cartazes-lote.zip');
      
      // Save to Network Posters if admin
      if (user?.role === 'admin') {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const zipBase64 = reader.result as string;
          await idb.addPoster({
            title: `Lote de Cartazes (${parsedBatchRows.length} itens)${batchSelectedStore !== 'all' ? ` - ${db.getStores().find(s => s.id === batchSelectedStore)?.name}` : ''}`,
            imageUrl: firstImageBase64,
            fileData: zipBase64,
            fileType: 'zip',
            targetStoreId: batchSelectedStore === 'all' ? undefined : batchSelectedStore
          });
          window.dispatchEvent(new CustomEvent('posterDownloaded'));
        };
        reader.readAsDataURL(content);
      }
      
      setStep(3);
    } catch (error) {
      console.error('Error processing batch:', error);
      alert('Erro ao processar o arquivo Excel.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Manual Handlers
  const handleManualChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setManualData(prev => ({ ...prev, [name]: value }));
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'banner' | 'bg') => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        
        // Compress image before saving
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
          
          if (type === 'bg') {
            setPosterSettings(prev => ({ ...prev, bgImage: compressedDataUrl }));
          } else {
            setManualData(prev => ({ ...prev, bannerUrl: compressedDataUrl }));
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    }
  };

  const updateElement = (id: string, updates: Partial<ElementState>) => {
    setElements(prev => ({
      ...prev,
      [id]: { ...prev[id] || defaultElementsState[id], ...updates }
    }));
  };

  const savePreset = async () => {
    if (!presetName.trim()) return;
    
    let thumbnail = '';
    if (posterRef.current) {
      setSelectedId(null);
      await new Promise(resolve => setTimeout(resolve, 100)); // Wait for selection outline to disappear
      try {
        thumbnail = await toJpeg(posterRef.current, { quality: 0.2, pixelRatio: 0.2 });
      } catch (e) {
        console.error("Failed to capture thumbnail", e);
      }
    }

    const preset = { manualData, posterSettings, layout, elements, thumbnail };
    const newPresets = { ...savedPresets, [presetName]: preset };
    
    try {
      await idb.savePreset(presetName, preset);
      setSavedPresets(newPresets);
      setShowSaveModal(false);
      setPresetName('');
    } catch (error) {
      console.error('Error saving preset:', error);
      alert('Erro ao salvar o preset. O armazenamento pode estar cheio. Tente excluir presets antigos.');
    }
  };

  const loadPreset = (name: string) => {
    const preset = savedPresets[name];
    if (preset) {
      setManualData(preset.manualData);
      if (preset.posterSettings) setPosterSettings(preset.posterSettings);
      setLayout(preset.layout);
      setElements(preset.elements || defaultElementsState);
      setShowLoadModal(false);
    }
  };
  
  const deletePreset = async (name: string) => {
    try {
      await idb.deletePreset(name);
      const newPresets = { ...savedPresets };
      delete newPresets[name];
      setSavedPresets(newPresets);
    } catch (error) {
      console.error('Error deleting preset:', error);
    }
  };

  const downloadPoster = async () => {
    if (!posterRef.current) return;
    setSelectedId(null); // Deselect before capturing
    setIsDownloading(true);
    
    // Wait for state update to reflect in DOM
    await new Promise(resolve => setTimeout(resolve, 100));

    try {
      const element = posterRef.current;
      
      // html-to-image captures the element exactly as it is (perfect print)
      const dataUrl = await toJpeg(element, {
        quality: 1.0,
        pixelRatio: 4, // High resolution
        backgroundColor: '#FFFFFF',
        style: {
          transform: 'none', // Reset any scaling applied to the container for preview
          transformOrigin: 'top left',
          margin: '0',
        }
      });
      
      const pdf = new jsPDF({
        orientation: layout,
        unit: 'mm',
        format: 'a4',
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      // Draw image to fill the entire A4 page perfectly
      pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`cartaz-${manualData.productName.replace(/\s+/g, '-').toLowerCase() || 'oferta'}.pdf`);
      
      if (user?.role === 'admin') {
        const pdfBlob = pdf.output('blob');
        const reader = new FileReader();
        reader.onloadend = async () => {
          const pdfBase64 = reader.result as string;
          await idb.addPoster({
            title: manualData.productName || 'Cartaz',
            imageUrl: dataUrl,
            fileData: pdfBase64,
            fileType: 'pdf'
          });
          window.dispatchEvent(new CustomEvent('posterDownloaded'));
        };
        reader.readAsDataURL(pdfBlob);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const addToQueue = async () => {
    if (!posterRef.current) return;
    setSelectedId(null);
    setIsDownloading(true);
    await new Promise(resolve => setTimeout(resolve, 100));
    try {
      const element = posterRef.current;
      const dataUrl = await toJpeg(element, {
        quality: 1.0,
        pixelRatio: 4,
        backgroundColor: '#FFFFFF',
        style: { transform: 'none', transformOrigin: 'top left', margin: '0' }
      });
      setQueue(prev => [...prev, { name: `cartaz-${manualData.productName.replace(/\s+/g, '-').toLowerCase() || 'oferta'}-${Date.now()}.jpg`, dataUrl }]);
    } catch (error) {
      console.error('Error adding to queue:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const downloadQueueZip = async () => {
    if (queue.length === 0) return;
    setIsDownloading(true);
    try {
      const zip = new JSZip();
      const allPdf = new jsPDF({
        orientation: layout,
        unit: 'mm',
        format: 'a4',
      });

      queue.forEach((item, index) => {
        const pdf = new jsPDF({
          orientation: layout,
          unit: 'mm',
          format: 'a4',
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        pdf.addImage(item.dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
        const pdfBlob = pdf.output('blob');
        
        const fileName = item.name.replace('.jpg', '.pdf');
        zip.file(fileName, pdfBlob);

        if (index > 0) {
          allPdf.addPage();
        }
        allPdf.addImage(item.dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      });

      const allPdfBlob = allPdf.output('blob');
      zip.file('#ofertapack.pdf', allPdfBlob);

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, 'cartazes-fila.zip');
      
      if (user?.role === 'admin') {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const zipBase64 = reader.result as string;
          await idb.addPoster({
            title: `Fila de Cartazes (${queue.length} itens)`,
            imageUrl: queue[0].dataUrl,
            fileData: zipBase64,
            fileType: 'zip'
          });
          window.dispatchEvent(new CustomEvent('posterDownloaded'));
        };
        reader.readAsDataURL(content);
      }
      
      setQueue([]);
    } catch (error) {
      console.error('Error generating ZIP:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  const AutoResizeText = ({ text, baseFontSizeRem, color, className }: { text: string, baseFontSizeRem: number, color: string, className: string }) => {
    const textRef = useRef<HTMLHeadingElement>(null);
    const [fontSize, setFontSize] = useState(baseFontSizeRem);

    useEffect(() => {
      if (!textRef.current) return;
      const el = textRef.current;
      
      let currentSize = baseFontSizeRem;
      el.style.fontSize = `${currentSize}rem`;
      
      const adjustSize = () => {
        const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        let lineHeightPx = currentSize * rootFontSize * 1.25;
        
        // If scrollHeight is greater than 4.2 lines (meaning it spilled to 5th line)
        if (el.scrollHeight > lineHeightPx * 4.2 && currentSize > 1.5) {
          currentSize -= 0.1;
          el.style.fontSize = `${currentSize}rem`;
          requestAnimationFrame(adjustSize);
        } else {
          setFontSize(currentSize);
        }
      };
      
      requestAnimationFrame(adjustSize);
    }, [text, baseFontSizeRem]);

    return (
      <h2 
        ref={textRef}
        className={className}
        style={{ color, fontSize: `${fontSize}rem` }}
      >
        {text}
      </h2>
    );
  };

  const DraggableElement = ({ id, children, className, style }: { id: string, children: React.ReactNode, className?: string, style?: React.CSSProperties }) => {
    const state = elements[id] || defaultElementsState[id] || { scale: 1, alignX: 'center', alignY: 'center', x: 0, y: 0 };
    const isSelected = selectedId === id;
    const x = useMotionValue(state.x);
    const y = useMotionValue(state.y);

    React.useEffect(() => {
      x.set(state.x);
      y.set(state.y);
    }, [state.x, state.y, x, y]);

    const centerAxis = (axis: 'x' | 'y') => {
      if (axis === 'x') {
        x.set(0);
        updateElement(id, { x: 0 });
      }
      if (axis === 'y') {
        y.set(0);
        updateElement(id, { y: 0 });
      }
    };

    return (
      <motion.div
        id={`draggable-${id}`}
        drag
        dragConstraints={posterRef}
        dragMomentum={false}
        onDragEnd={() => updateElement(id, { x: x.get(), y: y.get() })}
        style={{ x, y, width: state.width ? `${state.width}px` : undefined, ...style }}
        onPointerDown={(e) => { e.stopPropagation(); setSelectedId(id); }}
        className={cn(
          "cursor-move relative z-20 group rounded-lg transition-colors",
          !className?.includes('w-') && !state.width && "w-full",
          isSelected ? "ring-2 ring-yellow-500/50 bg-yellow-500/5" : "hover:ring-2 hover:ring-yellow-500/30 hover:bg-yellow-500/5",
          className
        )}
      >
        {isSelected && (
          <div className="absolute -top-2 -right-2 bg-blue-600 text-white p-1.5 rounded-full shadow-lg z-30 pointer-events-none">
            <Move className="w-3 h-3" />
          </div>
        )}
        <div style={{ 
          textAlign: state.alignX as any,
          fontWeight: state.isBold ? 'bold' : 'normal',
          fontStyle: state.isItalic ? 'italic' : 'normal',
          textDecoration: state.isUnderline ? 'underline' : 'none',
          width: '100%',
          height: '100%'
        }}>
          {children}
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-7xl mx-auto space-y-8 h-full flex flex-col">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight flex items-center gap-3 text-gray-900">
            Fabricar Cartazes
            <span className="px-2 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-600 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Studio
            </span>
          </h1>
          <p className="text-gray-500 mt-1">Crie cartazes individualmente com preview em tempo real ou processe planilhas em lote.</p>
        </div>

        {/* Mode Switcher */}
        <div className="flex p-1 bg-white border border-gray-200 rounded-lg shadow-sm">
          <button
            onClick={() => setMode('manual')}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-md transition-all",
              mode === 'manual' ? "bg-blue-50 text-blue-700 shadow-sm" : "text-gray-500 hover:text-gray-900"
            )}
          >
            Criação Manual
          </button>
          <button
            onClick={() => setMode('batch')}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-md transition-all",
              mode === 'batch' ? "bg-blue-50 text-blue-700 shadow-sm" : "text-gray-500 hover:text-gray-900"
            )}
          >
            Lote (Excel)
          </button>
        </div>
      </div>

      <div className="flex-1 relative min-h-0 overflow-hidden">
        <div
          className={cn(
            "flex-col lg:flex-row gap-8 h-full w-full",
            mode === 'manual' ? "flex" : "absolute -left-[9999px] top-0 pointer-events-none"
          )}
        >
          {/* Left: Controls */}
          <div className="w-full lg:w-[400px] flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
            <AnimatePresence>
              {selectedId && (
                <motion.div 
                  initial={{ opacity: 0, y: -20, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -20, height: 0 }}
                  className="bg-white border border-blue-200 rounded-2xl p-6 space-y-4 shadow-sm relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <h3 className="text-sm font-medium text-blue-700 flex items-center gap-2">
                      <Settings2 className="w-4 h-4" />
                      Propriedades do Elemento
                    </h3>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)} className="h-6 w-6 p-0 rounded-full text-gray-400 hover:text-gray-600">
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-gray-500">Tamanho</Label>
                    <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-md border border-gray-200">
                      <button onClick={() => updateElement(selectedId, { scale: Math.max(0.5, (elements[selectedId]?.scale || 1) - 0.1) })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="text-xs font-medium text-gray-700 flex-1 text-center">{Math.round((elements[selectedId]?.scale || 1) * 100)}%</span>
                      <button onClick={() => updateElement(selectedId, { scale: Math.min(3, (elements[selectedId]?.scale || 1) + 0.1) })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  
                  {selectedId !== 'priceBox' && (
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-500">Alinhamento</Label>
                      <div className="flex items-center justify-between bg-gray-50 p-1 rounded-md border border-gray-200">
                        <button onClick={() => updateElement(selectedId, { alignX: 'left' })} className={cn("p-1.5 rounded transition-all", elements[selectedId]?.alignX === 'left' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900")}><AlignLeft className="w-3.5 h-3.5" /></button>
                        <button onClick={() => updateElement(selectedId, { alignX: 'center' })} className={cn("p-1.5 rounded transition-all", elements[selectedId]?.alignX === 'center' || !elements[selectedId]?.alignX ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900")}><AlignCenter className="w-3.5 h-3.5" /></button>
                        <button onClick={() => updateElement(selectedId, { alignX: 'right' })} className={cn("p-1.5 rounded transition-all", elements[selectedId]?.alignX === 'right' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900")}><AlignRight className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  )}
                </div>

                {selectedId !== 'priceBox' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Estilo</Label>
                        <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-md border border-gray-200">
                          <button onClick={() => updateElement(selectedId, { isBold: !elements[selectedId]?.isBold })} className={cn("p-1.5 rounded transition-all flex-1 flex justify-center", elements[selectedId]?.isBold ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900")}><Bold className="w-3.5 h-3.5" /></button>
                          <button onClick={() => updateElement(selectedId, { isItalic: !elements[selectedId]?.isItalic })} className={cn("p-1.5 rounded transition-all flex-1 flex justify-center", elements[selectedId]?.isItalic ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900")}><Italic className="w-3.5 h-3.5" /></button>
                          <button onClick={() => updateElement(selectedId, { isUnderline: !elements[selectedId]?.isUnderline })} className={cn("p-1.5 rounded transition-all flex-1 flex justify-center", elements[selectedId]?.isUnderline ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900")}><Underline className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-gray-500">Cor</Label>
                        <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-md border border-gray-200">
                          <div className="w-5 h-5 rounded border border-gray-300 shadow-sm overflow-hidden relative">
                            <input type="color" className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer" value={elements[selectedId]?.color || '#000000'} onChange={(e) => updateElement(selectedId, { color: e.target.value })} />
                          </div>
                          <span className="text-xs font-medium text-gray-600 uppercase">{elements[selectedId]?.color || '#000000'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-500">Largura da Caixa</Label>
                      <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-md border border-gray-200">
                        <button onClick={() => updateElement(selectedId, { width: Math.max(50, (elements[selectedId]?.width || 400) - 20) })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-medium text-gray-700 flex-1 text-center">{elements[selectedId]?.width ? `${elements[selectedId]?.width}px` : 'Auto'}</span>
                        <button onClick={() => updateElement(selectedId, { width: (elements[selectedId]?.width || 400) + 20 })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Plus className="w-3.5 h-3.5" /></button>
                        {elements[selectedId]?.width && (
                          <button onClick={() => updateElement(selectedId, { width: undefined })} className="p-1.5 hover:bg-white rounded text-red-500 hover:text-red-700 shadow-sm transition-all text-xs font-medium" title="Restaurar padrão">Auto</button>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {selectedId === 'priceBox' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-500">Largura</Label>
                      <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-md border border-gray-200">
                        <button onClick={() => updateElement(selectedId, { width: Math.max(50, (elements[selectedId]?.width || 300) - 20) })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-medium text-gray-700 flex-1 text-center">{elements[selectedId]?.width || 300}px</span>
                        <button onClick={() => updateElement(selectedId, { width: (elements[selectedId]?.width || 300) + 20 })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-500">Altura</Label>
                      <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-md border border-gray-200">
                        <button onClick={() => updateElement(selectedId, { height: Math.max(50, (elements[selectedId]?.height || 200) - 20) })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-medium text-gray-700 flex-1 text-center">{elements[selectedId]?.height || 200}px</span>
                        <button onClick={() => updateElement(selectedId, { height: (elements[selectedId]?.height || 200) + 20 })} className="p-1.5 hover:bg-white rounded text-gray-500 hover:text-gray-900 shadow-sm transition-all"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-500">Cor de Fundo</Label>
                      <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-md border border-gray-200">
                        <div className="w-5 h-5 rounded border border-gray-300 shadow-sm overflow-hidden relative">
                          <input type="color" className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer" value={elements[selectedId]?.bgColor || '#E53E3E'} onChange={(e) => updateElement(selectedId, { bgColor: e.target.value })} />
                        </div>
                        <span className="text-xs font-medium text-gray-600 uppercase">{elements[selectedId]?.bgColor || '#E53E3E'}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-gray-500">Cor da Borda</Label>
                      <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-md border border-gray-200">
                        <div className="w-5 h-5 rounded border border-gray-300 shadow-sm overflow-hidden relative">
                          <input type="color" className="absolute -top-2 -left-2 w-10 h-10 cursor-pointer" value={elements[selectedId]?.borderColor || '#ECC94B'} onChange={(e) => updateElement(selectedId, { borderColor: e.target.value })} />
                        </div>
                        <span className="text-xs font-medium text-gray-600 uppercase">{elements[selectedId]?.borderColor || '#ECC94B'}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="text-xs text-gray-500">Posição</Label>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => updateElement(selectedId, { x: 0 })}>
                      Centralizar Horizontal
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => updateElement(selectedId, { y: 0 })}>
                      Centralizar Vertical
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

            <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-6 shadow-sm">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
                  <Settings2 className="w-5 h-5 text-blue-600" />
                  <h2 className="text-lg font-medium text-gray-900">Configuração do Cartaz</h2>
                  <Button 
                    variant={posterSettings.isMega10 ? "default" : "outline"}
                    size="sm"
                    className={cn("ml-auto transition-colors", posterSettings.isMega10 ? "bg-red-600 hover:bg-red-700 text-white border-red-600" : "border-red-200 text-red-600 hover:bg-red-50")}
                    onClick={() => {
                      const isMega = !posterSettings.isMega10;
                      setPosterSettings(prev => ({ ...prev, isMega10: isMega }));
                      if (isMega) {
                        setManualData(prev => ({
                          ...prev,
                          oldPrice: 'LEVE 3 UNID POR',
                          limit: 'LIMITE DE: 3 COMBOS POR CLIENTE',
                          validUntil: 'OFERTA VÁLIDA PARA 01 A 05/11/2026\n*Ou enquanto durar o estoque',
                        }));
                        updateElement('oldPrice', { isBold: true, color: '#E53E3E' });
                        updateElement('priceBox', { bgColor: '#000000', borderColor: '#E53E3E' });
                        updateElement('priceValue', { color: '#FDE047' }); // Yellow text for MEGA 10
                      } else {
                        setManualData(prev => ({
                          ...prev,
                          oldPrice: '6,99',
                          limit: 'Máximo de 12 UNID. por cliente',
                          validUntil: 'Válido até 30/10/2026',
                        }));
                        updateElement('oldPrice', { isBold: false, color: '#000000' });
                        updateElement('priceBox', { bgColor: '#E53E3E', borderColor: '#ECC94B' });
                        updateElement('priceValue', { color: '#FFFFFF' });
                      }
                    }}
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    MEGA 10
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="productName" className="text-gray-700">Nome do Produto</Label>
                    </div>
                    <textarea 
                      id="productName" name="productName" 
                      value={manualData.productName} onChange={handleManualChange as any}
                      placeholder="Ex: Arroz Tipo 1 5kg"
                      className="flex min-h-[80px] w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-y text-gray-900"
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={posterSettings.showSubtitle}
                        onChange={(e) => setPosterSettings(prev => ({ ...prev, showSubtitle: e.target.checked }))}
                        className="rounded border-gray-300 bg-white text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-600">Subtítulo</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={posterSettings.showCustomText}
                        onChange={(e) => setPosterSettings(prev => ({ ...prev, showCustomText: e.target.checked }))}
                        className="rounded border-gray-300 bg-white text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-600">Texto Adicional</span>
                    </label>
                  </div>

                  {posterSettings.showSubtitle && (
                    <div className="space-y-2">
                      <Label htmlFor="subtitle" className="text-gray-700">Subtítulo</Label>
                      <textarea 
                        id="subtitle" name="subtitle" 
                        value={manualData.subtitle} onChange={handleManualChange as any}
                        placeholder="Ex: Lata 350ml"
                        className="flex min-h-[60px] w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-y text-gray-900"
                      />
                    </div>
                  )}

                  {posterSettings.showCustomText && (
                    <div className="space-y-2">
                      <Label htmlFor="customText" className="text-gray-700">Texto Adicional</Label>
                      <textarea 
                        id="customText" name="customText" 
                        value={manualData.customText} onChange={handleManualChange as any}
                        placeholder="Ex: Oferta Especial"
                        className="flex min-h-[60px] w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-y text-gray-900"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="oldPrice" className="text-gray-700">{posterSettings.isMega10 ? "Texto Promoção" : "Preço Anterior (R$)"}</Label>
                      <Input 
                        id="oldPrice" name="oldPrice" 
                        value={manualData.oldPrice} onChange={handleManualChange}
                        placeholder={posterSettings.isMega10 ? "LEVE X UNID POR" : "0,00"}
                        className="bg-white border-gray-200 text-gray-900"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="newPrice" className="text-red-600 font-bold">Preço Promoção (R$)</Label>
                      </div>
                      <Input 
                        id="newPrice" name="newPrice" 
                        value={manualData.newPrice} onChange={handleManualChange}
                        placeholder="0,00"
                        className="border-red-200 focus:border-red-500 bg-red-50 text-red-600 font-bold"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="limit" className="text-gray-700">Limite (Opcional)</Label>
                    </div>
                    <textarea 
                      id="limit" name="limit" 
                      value={manualData.limit} onChange={handleManualChange as any}
                      placeholder="Ex: Máximo 3 por cliente"
                      className="flex min-h-[60px] w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-y text-gray-900"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="validUntil" className="text-gray-700">Data da Oferta</Label>
                    <Input 
                      id="validUntil" name="validUntil" 
                      value={manualData.validUntil} onChange={handleManualChange}
                      placeholder="Ex: Válido até 31/12"
                      className="bg-white border-gray-200 text-gray-900"
                    />
                    <div className="pt-4 flex gap-2">
                      {user?.role === 'admin' && (
                        <Button variant="outline" className="flex-1" onClick={() => setShowSaveModal(true)}>
                          <Save className="w-4 h-4 mr-2" /> Salvar Preset
                        </Button>
                      )}
                      <Button variant="outline" className="flex-1" onClick={() => setShowLoadModal(true)}>
                        <Upload className="w-4 h-4 mr-2" /> Carregar Preset
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label className="text-gray-700">Formato do Cartaz</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setLayout('portrait')}
                        className={cn(
                          "h-10 rounded-lg border-2 transition-all flex items-center justify-center text-sm font-medium",
                          layout === 'portrait' ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 hover:border-gray-300 text-gray-500 bg-white"
                        )}
                      >
                        Retrato (A4)
                      </button>
                      <button
                        onClick={() => setLayout('landscape')}
                        className={cn(
                          "h-10 rounded-lg border-2 transition-all flex items-center justify-center text-sm font-medium",
                          layout === 'landscape' ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 hover:border-gray-300 text-gray-500 bg-white"
                        )}
                      >
                        Paisagem (A4)
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label className="text-gray-700">Background do Cartaz</Label>
                    <div className="flex gap-2 items-center">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={posterSettings.bgColor}
                          onChange={(e) => setPosterSettings(prev => ({ ...prev, bgColor: e.target.value }))}
                          className="w-8 h-8 rounded cursor-pointer bg-transparent border-0 p-0"
                          title="Cor de Fundo"
                        />
                        <span className="text-xs text-gray-500">Cor</span>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'image/*';
                            input.onchange = (e: any) => handleImageUpload(e, 'bg');
                            input.click();
                          }}
                        >
                          <UploadCloud className="w-4 h-4 mr-2" />
                          Upload Imagem
                        </Button>
                        {posterSettings.bgImage && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => setPosterSettings(prev => ({ ...prev, bgImage: undefined }))}
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            Remover
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label className="text-gray-700">Banner / Imagem do Produto (Opcional)</Label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "w-full h-32 rounded-lg border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative bg-white",
                        manualData.bannerUrl && !globalBanners.some(b => b.url === manualData.bannerUrl) ? "border-blue-500/50" : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      )}
                    >
                      {manualData.bannerUrl && !globalBanners.some(b => b.url === manualData.bannerUrl) ? (
                        <>
                          <img src={manualData.bannerUrl} alt="Banner" className="w-full h-full object-cover opacity-50" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 hover:opacity-100 transition-opacity">
                            <span className="text-sm font-medium text-white">Trocar Imagem</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-6 h-6 text-gray-400 mb-2" />
                          <span className="text-sm text-gray-500">Clique para enviar imagem</span>
                        </>
                      )}
                      <input 
                        type="file" ref={fileInputRef} className="hidden" 
                        accept="image/*" onChange={(e) => handleImageUpload(e, 'banner')}
                      />
                    </div>
                    
                    <div className="pt-2">
                      <Label className="text-xs text-gray-500 mb-2 block">Ou escolha da galeria:</Label>
                      <div className="grid grid-cols-4 gap-2">
                        {globalBanners.map((banner) => (
                          <div
                            key={banner.id}
                            onClick={() => setManualData(prev => ({ ...prev, bannerUrl: banner.url }))}
                            className={cn(
                              "aspect-video rounded-md overflow-hidden cursor-pointer border-2 transition-all",
                              manualData.bannerUrl === banner.url ? "border-blue-500" : "border-transparent hover:border-gray-300"
                            )}
                            title={banner.name}
                          >
                            <img src={banner.url} alt={banner.name} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                      {manualData.bannerUrl && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => setManualData(prev => ({ ...prev, bannerUrl: '' }))}
                          className="w-full mt-2 text-red-500 hover:text-red-600 hover:bg-red-50"
                        >
                          Remover Banner
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 space-y-2">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="lg" onClick={downloadPoster} isLoading={isDownloading}>
                    <Download className="w-4 h-4 mr-2" />
                    Exportar PDF Alta Resolução
                  </Button>
                  <Button className="w-full" size="lg" variant="secondary" onClick={addToQueue} isLoading={isDownloading}>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar à Fila ({queue.length})
                  </Button>
                  {queue.length > 0 && (
                    <Button className="w-full" size="lg" variant="outline" onClick={downloadQueueZip} isLoading={isDownloading}>
                      <Download className="w-4 h-4 mr-2" />
                      Baixar Fila em .ZIP
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Live Preview */}
            <div 
              className="flex-1 bg-gray-100 border border-gray-200 rounded-2xl p-4 flex items-center justify-center relative overflow-hidden shadow-inner"
              onPointerDown={() => setSelectedId(null)}
            >
              {/* Background Grid for context */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />
              
              <div className="absolute top-4 right-4 z-10">
                <span className="px-3 py-1 rounded-full bg-white/80 backdrop-blur border border-gray-200 text-xs font-medium text-gray-600 flex items-center gap-2 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Preview (A4)
                </span>
              </div>

              {/* The Poster Paper Wrapper for Zoom */}
              <div className="w-full h-full flex items-center justify-center overflow-auto custom-scrollbar relative">
                
                {/* Zoom Controls */}
                <div className="fixed bottom-8 right-8 z-50 flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1 shadow-lg">
                  <button onClick={() => setZoom(z => Math.max(0.2, z - 0.1))} className="p-2 hover:bg-gray-50 rounded text-gray-500 hover:text-gray-900 transition-colors"><ZoomOut className="w-4 h-4" /></button>
                  <span className="text-xs font-medium w-12 text-center text-gray-700">{Math.round(zoom * 100)}%</span>
                  <button onClick={() => setZoom(z => Math.min(3, z + 0.1))} className="p-2 hover:bg-gray-50 rounded text-gray-500 hover:text-gray-900 transition-colors"><ZoomIn className="w-4 h-4" /></button>
                  <div className="w-px h-4 bg-gray-200 mx-1" />
                  <button onClick={() => setZoom(1)} className="p-2 hover:bg-gray-50 rounded text-gray-500 hover:text-gray-900 transition-colors" title="Tamanho Original"><Maximize className="w-4 h-4" /></button>
                </div>

                <div style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s ease-out', transformOrigin: 'center' }}>
                  <motion.div 
                    layout
                    id="poster-capture-area"
                    ref={posterRef}
                    className={cn(
                      "relative z-10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden bg-white border border-black",
                      layout === 'portrait' ? "w-[500px] h-[707px]" : "w-[707px] h-[500px]"
                    )}
                  >
                    <div className="w-full h-full relative flex flex-col overflow-hidden" style={{ backgroundColor: posterSettings.bgColor, color: '#000000' }}>
                      {/* Banner Area */}
                      <div 
                        className={cn(
                          "relative w-full border-b-8 shrink-0",
                          layout === 'portrait' ? "h-[21%]" : "h-[30%]"
                        )} 
                        style={{ borderColor: posterSettings.bannerBorderColor, backgroundColor: posterSettings.bgColor === '#FFFFFF' ? '#F4F4F5' : '#18181B' }}
                      >
                        {manualData.bannerUrl ? (
                          <img src={manualData.bannerUrl} alt="Banner" crossOrigin="anonymous" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-20">
                            <ImageIcon className="w-12 h-12" style={{ color: '#000000' }} />
                          </div>
                        )}
                      </div>

                      {/* Content Area */}
                      <div className={cn(
                        "flex-1 p-0 flex",
                        layout === 'portrait' ? "flex-col" : "flex-row justify-between items-center gap-6"
                      )}>
                        <div className={cn(
                          "flex flex-col items-center text-center w-full px-8",
                          layout === 'portrait' ? "flex-1 pt-6" : "w-[55%] h-full justify-center"
                        )}>
                          <div className="flex flex-col items-center justify-center w-full">
                            <DraggableElement id="productName">
                              <AutoResizeText
                                text={manualData.productName || 'NOME DO PRODUTO'}
                                baseFontSizeRem={(layout === 'portrait' ? 2.5 : 3.5) * (elements['productName']?.scale || 1)}
                                color={elements['productName']?.color || '#000000'}
                                className="font-display font-black leading-tight uppercase tracking-tight break-words whitespace-pre-wrap"
                              />
                            </DraggableElement>

                            {posterSettings.showSubtitle && (
                              <DraggableElement id="subtitle" className="mt-1">
                                <h3 className="font-medium uppercase tracking-wide break-words whitespace-pre-wrap"
                                    style={{ 
                                      color: elements['subtitle']?.color || '#666666',
                                      fontSize: `${(layout === 'portrait' ? 1.25 : 1.5) * (elements['subtitle']?.scale || 1)}rem`
                                    }}>
                                  {manualData.subtitle || 'Subtítulo'}
                                </h3>
                              </DraggableElement>
                            )}
                          </div>

                          {posterSettings.showCustomText && (
                            <DraggableElement id="customText" className="mt-4">
                              <p className="font-medium break-words whitespace-pre-wrap"
                                 style={{ 
                                   color: elements['customText']?.color || '#000000',
                                   fontSize: `${(layout === 'portrait' ? 1.125 : 1.25) * (elements['customText']?.scale || 1)}rem`
                                 }}>
                                {manualData.customText || 'Texto Adicional'}
                              </p>
                            </DraggableElement>
                          )}

                          {layout === 'landscape' && (manualData.limit || manualData.validUntil) && (
                            <DraggableElement id="footer" className="mt-8 flex flex-col gap-2">
                              {manualData.limit && (
                                <div className="font-bold uppercase whitespace-pre-wrap" style={{ 
                                  color: elements['footer']?.color || '#000000',
                                  fontSize: `${1.125 * (elements['footer']?.scale || 1)}rem`
                                }}>
                                  {manualData.limit}
                                </div>
                              )}
                              {manualData.validUntil && (
                                <div className="font-medium opacity-70 whitespace-pre-wrap" style={{ 
                                  color: elements['footer']?.color || '#000000',
                                  fontSize: `${0.875 * (elements['footer']?.scale || 1)}rem`
                                }}>
                                  {manualData.validUntil}
                                </div>
                              )}
                            </DraggableElement>
                          )}
                        </div>

                        <div className={cn(
                          "flex flex-col relative items-center w-full px-8",
                          layout === 'portrait' ? "mt-auto space-y-2 h-[250px] justify-center pb-6" : "w-[40%] h-full justify-center space-y-4"
                        )}>
                          {manualData.oldPrice && (
                            <DraggableElement id="oldPrice" className="z-20">
                              <div className={cn(
                                "font-bold",
                                posterSettings.isMega10 ? "uppercase tracking-tight font-display font-black" : "line-through decoration-2 opacity-60"
                              )} style={{ 
                                color: elements['oldPrice']?.color || '#000000',
                                fontSize: posterSettings.isMega10 
                                  ? `${(layout === 'portrait' ? 2.5 : 3.5) * (elements['productName']?.scale || 1)}rem` 
                                  : `${(layout === 'portrait' ? 1.5 : 1.875) * (elements['oldPrice']?.scale || 1)}rem`
                              }}>
                                {posterSettings.isMega10 ? manualData.oldPrice : `De: R$ ${manualData.oldPrice}`}
                              </div>
                            </DraggableElement>
                          )}
                          
                          <div className="relative flex flex-col items-center justify-center w-full h-[200px]">
                            <DraggableElement id="priceBox" className="absolute z-0 w-auto">
                              <div 
                                className="rounded-3xl shadow-2xl border-4" 
                                style={{ 
                                  width: elements['priceBox']?.width || 300, 
                                  height: elements['priceBox']?.height || 200, 
                                  backgroundColor: elements['priceBox']?.bgColor || '#E53E3E', 
                                  borderColor: elements['priceBox']?.borderColor || '#C53030' 
                                }} 
                              />
                            </DraggableElement>

                            {!posterSettings.isMega10 && (
                              <DraggableElement id="pricePrefix" className="z-10">
                                <div className="font-bold uppercase tracking-wider opacity-90"
                                     style={{ 
                                       color: elements['pricePrefix']?.color || '#FFFFFF',
                                       fontSize: `${(layout === 'portrait' ? 0.875 : 1.25) * (elements['pricePrefix']?.scale || 1)}rem`
                                     }}>
                                  Por Apenas
                                </div>
                              </DraggableElement>
                            )}

                            <DraggableElement id="priceValue" className="z-10 mt-2">
                              <div className="font-display font-black leading-none tracking-tighter flex items-start gap-2 justify-center"
                                   style={{
                                     color: elements['priceValue']?.color || '#FFFFFF',
                                     fontSize: `${(layout === 'portrait' ? 4 : 5.5) * (elements['priceValue']?.scale || 1)}rem`
                                   }}>
                                <span style={{ fontSize: '0.4em', marginTop: '0.1em' }}>R$</span>
                                {manualData.newPrice || '0,00'}
                              </div>
                            </DraggableElement>
                          </div>
                        </div>

                        {/* Footer Info for Portrait */}
                        {layout === 'portrait' && (manualData.limit || manualData.validUntil) && (
                          <DraggableElement id="footer" className="mt-4 flex flex-col gap-1 px-8 mb-6">
                            {manualData.limit && (
                              <div className="font-bold uppercase whitespace-pre-wrap" style={{ 
                                color: elements['footer']?.color || '#000000',
                                fontSize: `${0.875 * (elements['footer']?.scale || 1)}rem`
                              }}>
                                {manualData.limit}
                              </div>
                            )}
                            {manualData.validUntil && (
                              <div className="font-medium opacity-70 whitespace-pre-wrap" style={{ 
                                color: elements['footer']?.color || '#000000',
                                fontSize: `${0.75 * (elements['footer']?.scale || 1)}rem`
                              }}>
                                {manualData.validUntil}
                              </div>
                            )}
                          </DraggableElement>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>

        <div
          className={cn(
            "flex-1 flex-col h-full",
            mode === 'batch' ? "flex" : "hidden"
          )}
        >
          {/* Stepper */}
          <div className="flex items-center gap-4 mb-8 max-w-3xl mx-auto">
              {[
                { num: 1, label: 'Upload' },
                { num: 2, label: 'Configuração' },
                { num: 3, label: 'Download' }
              ].map((s, i) => (
                <React.Fragment key={s.num}>
                  <div className={cn(
                    "flex items-center gap-2",
                    step >= s.num ? "text-blue-600" : "text-gray-400"
                  )}>
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border",
                      step >= s.num ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-gray-50"
                    )}>
                      {step > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
                    </div>
                    <span className="text-sm font-medium hidden sm:block">{s.label}</span>
                  </div>
                  {i < 2 && (
                    <div className={cn(
                      "flex-1 h-px",
                      step > s.num ? "bg-blue-200" : "bg-gray-200"
                    )} />
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Content Area */}
            <div className="bg-white border border-gray-200 rounded-2xl p-8 min-h-[400px] flex flex-col max-w-4xl mx-auto shadow-sm">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex-1 flex flex-col items-center justify-center w-full"
                  >
                    {batchInputMode === 'upload' ? (
                      <div className="w-full flex flex-col items-center">
                        <div
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          className={cn(
                            "w-full max-w-xl aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-8 transition-all duration-200 cursor-pointer bg-white",
                            isDragging 
                              ? "border-blue-500 bg-blue-50 scale-[1.02]" 
                              : "border-gray-300 hover:border-gray-400 hover:bg-gray-50"
                          )}
                          onClick={() => document.getElementById('file-upload')?.click()}
                        >
                          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4 shadow-sm">
                            <UploadCloud className={cn("w-8 h-8", isDragging ? "text-blue-500" : "text-gray-400")} />
                          </div>
                          <h3 className="text-lg font-medium mb-2 text-gray-900">Arraste sua planilha aqui</h3>
                          <p className="text-sm text-gray-500 text-center mb-6">
                            Suporta arquivos .xlsx e .csv até 50MB
                          </p>
                          <div className="text-xs text-gray-500 text-center mb-6 max-w-sm">
                            <p className="font-semibold mb-1 text-gray-700">Formato da Planilha (Colunas):</p>
                            <p>NOME DO PRODUTO | SUBTITULO | TEXTO ADICIONAL | PRECO ANTERIOR | PRECO PROMOCAO | LIMITE | VALIDADE</p>
                          </div>
                          <Button variant="secondary" onClick={(e) => {
                            e.stopPropagation();
                            document.getElementById('file-upload')?.click();
                          }}>
                            Procurar Arquivo
                          </Button>
                          <input 
                            id="file-upload" 
                            type="file" 
                            className="hidden" 
                            accept=".xlsx,.csv"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                processFile(e.target.files[0]);
                              }
                            }}
                          />
                        </div>
                        <div className="mt-8 flex items-center gap-4 w-full max-w-xl">
                          <div className="h-px bg-gray-200 flex-1" />
                          <span className="text-gray-400 text-sm font-medium">OU</span>
                          <div className="h-px bg-gray-200 flex-1" />
                        </div>
                        <Button variant="outline" className="mt-8" onClick={() => setBatchInputMode('manual')}>
                          <FileSpreadsheet className="w-4 h-4 mr-2" />
                          Digitar Dados Manualmente
                        </Button>
                      </div>
                    ) : (
                      <div className="w-full flex flex-col gap-4 max-w-5xl">
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <h3 className="text-lg font-medium text-gray-900">Entrada Manual de Dados</h3>
                            <p className="text-sm text-gray-500">Preencha as informações dos cartazes abaixo.</p>
                          </div>
                          <Button variant="ghost" size="sm" onClick={() => setBatchInputMode('upload')}>Voltar para Upload</Button>
                        </div>
                        <div className="overflow-x-auto border border-gray-200 rounded-lg bg-gray-50">
                          <table className="w-full text-sm text-left whitespace-nowrap">
                            <thead className="bg-gray-100 text-gray-600">
                              <tr>
                                <th className="p-3 font-medium">Produto</th>
                                <th className="p-3 font-medium">Subtítulo</th>
                                <th className="p-3 font-medium">Texto Adic.</th>
                                <th className="p-3 font-medium">Preço Antigo</th>
                                <th className="p-3 font-medium">Preço Novo</th>
                                <th className="p-3 font-medium">Limite</th>
                                <th className="p-3 font-medium">Validade</th>
                                <th className="p-3 w-10"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                              {manualBatchData.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-white transition-colors">
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="p-1">
                                      <input
                                        className="w-full bg-transparent border border-transparent hover:border-gray-300 focus:border-blue-500 rounded px-2 py-2 outline-none text-gray-900 transition-colors"
                                        value={cell}
                                        placeholder={['Ex: Arroz', '5kg', 'Oferta', '20,00', '15,99', 'Max 3', 'Até 10/10'][cIdx]}
                                        onChange={(e) => {
                                          const newData = [...manualBatchData];
                                          newData[rIdx][cIdx] = e.target.value;
                                          setManualBatchData(newData);
                                        }}
                                        onPaste={(e) => {
                                          const clipboardData = e.clipboardData.getData('Text');
                                          if (clipboardData.includes('\t') || clipboardData.includes('\n')) {
                                            e.preventDefault();
                                            // Split by newline, then by tab, and filter out empty rows
                                            const rows = clipboardData.split(/\r?\n/).filter(row => row.trim() !== '').map(r => r.split('\t'));
                                            const newData = [...manualBatchData];
                                            
                                            for (let i = 0; i < rows.length; i++) {
                                              const targetRow = rIdx + i;
                                              if (!newData[targetRow]) {
                                                newData.push(['', '', '', '', '', '', '']);
                                              }
                                              for (let j = 0; j < rows[i].length; j++) {
                                                const targetCol = cIdx + j;
                                                if (targetCol < 7 && rows[i][j] !== undefined) {
                                                  newData[targetRow][targetCol] = rows[i][j].trim();
                                                }
                                              }
                                            }
                                            
                                            // Remove empty trailing rows
                                            while (newData.length > 1 && newData[newData.length - 1].every(c => c === '')) {
                                              newData.pop();
                                            }
                                            
                                            setManualBatchData(newData);
                                          }
                                        }}
                                      />
                                    </td>
                                  ))}
                                  <td className="p-1 text-center">
                                    <button onClick={() => {
                                      if (manualBatchData.length > 1) {
                                        setManualBatchData(manualBatchData.filter((_, i) => i !== rIdx));
                                      }
                                    }} className="text-gray-400 hover:text-red-500 p-2 transition-colors"><Trash2 className="w-4 h-4"/></button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="flex justify-between mt-2">
                          <Button variant="outline" onClick={() => setManualBatchData([...manualBatchData, ['', '', '', '', '', '', '']])}>
                            <Plus className="w-4 h-4 mr-2" /> Adicionar Linha
                          </Button>
                          <Button onClick={() => {
                            const validRows = manualBatchData.filter(row => row.some(cell => cell.trim() !== ''));
                            if (validRows.length === 0) return alert('Adicione pelo menos uma linha com dados.');
                            setParsedBatchRows(validRows);
                            setStep(2);
                          }}>
                            Continuar <ChevronRight className="w-4 h-4 ml-2" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex-1 flex flex-col"
                  >
                    <div className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 bg-gray-50 mb-8">
                      <div className="w-12 h-12 rounded bg-blue-50 flex items-center justify-center">
                        <FileSpreadsheet className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{batchInputMode === 'upload' ? (file?.name || 'planilha_produtos.xlsx') : 'Dados Manuais'}</p>
                        <p className="text-xs text-gray-500">{parsedBatchRows.length} linhas detectadas</p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setStep(1)}>Voltar</Button>
                    </div>

                    <div className="grid grid-cols-2 gap-6 mb-8">
                      <div className="space-y-4">
                        <h4 className="text-sm font-medium text-gray-700">Template</h4>
                        <select 
                          value={batchSelectedPreset}
                          onChange={(e) => setBatchSelectedPreset(e.target.value)}
                          className="w-full p-4 rounded-lg border border-gray-200 bg-white text-gray-900 focus:border-blue-500 outline-none appearance-none shadow-sm"
                        >
                          <option value="">Padrão (Configuração Atual)</option>
                          {Object.keys(savedPresets).map(name => (
                            <option key={name} value={name}>{name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-4">
                        <h4 className="text-sm font-medium text-gray-700">Loja</h4>
                        <select
                          value={batchSelectedStore}
                          onChange={(e) => setBatchSelectedStore(e.target.value)}
                          className="w-full p-4 rounded-lg border border-gray-200 bg-white text-gray-900 focus:border-blue-500 outline-none appearance-none shadow-sm"
                        >
                          <option value="all">Todas as Lojas</option>
                          {db.getStores().map(store => (
                            <option key={store.id} value={store.id}>{store.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-auto flex justify-end">
                      <Button size="lg" onClick={handleProcess} isLoading={isProcessing}>
                        {isProcessing ? 'Processando Lote...' : 'Gerar Cartazes'}
                      </Button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex-1 flex flex-col items-center justify-center text-center"
                  >
                    <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mb-6 shadow-sm border border-green-100">
                      <CheckCircle2 className="w-10 h-10 text-green-500" />
                    </div>
                    <h3 className="text-2xl font-display font-semibold mb-2 text-gray-900">Cartazes Gerados com Sucesso!</h3>
                    <p className="text-gray-500 mb-8 max-w-md">
                      O download do arquivo ZIP com os cartazes foi iniciado.
                      {user?.role === 'admin' && " Os cartazes também foram adicionados à Rede de Cartazes para todas as lojas."}
                    </p>
                    
                    <div className="flex items-center gap-4">
                      <Button size="lg" variant="outline" onClick={() => setStep(1)}>
                        Gerar Novo Lote
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

      {/* Modals */}
      {showSaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-gray-200 rounded-2xl p-6 w-[400px] shadow-xl"
          >
            <h3 className="text-xl font-semibold mb-4 text-gray-900">Salvar Preset</h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="presetName" className="text-gray-700">Nome do Preset</Label>
                <Input
                  id="presetName"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Ex: Ofertas Fim de Semana"
                  autoFocus
                  className="bg-white border-gray-200 text-gray-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setShowSaveModal(false)}>Cancelar</Button>
                <Button onClick={savePreset} disabled={!presetName.trim()}>Salvar</Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {showLoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-gray-200 rounded-2xl p-6 w-[500px] shadow-xl max-h-[80vh] flex flex-col"
          >
            <h3 className="text-xl font-semibold mb-4 text-gray-900">Carregar Preset</h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2">
              {Object.keys(savedPresets).length === 0 ? (
                <p className="text-gray-500 text-center py-8">Nenhum preset salvo ainda.</p>
              ) : (
                Object.keys(savedPresets).map(name => (
                  <div key={name} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-gray-200 bg-gray-50 hover:bg-gray-100 transition-colors">
                    <span className="font-medium text-gray-900">{name}</span>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => deletePreset(name)}>
                        Excluir
                      </Button>
                      <Button size="sm" onClick={() => loadPreset(name)}>
                        Carregar
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-end pt-4 mt-4 border-t border-gray-100">
              <Button variant="ghost" onClick={() => setShowLoadModal(false)}>Fechar</Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}

