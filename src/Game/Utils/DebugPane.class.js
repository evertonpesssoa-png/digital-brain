
import { Pane } from 'tweakpane';
import * as THREE from 'three';

const THEME = {
  bg: '#121316',
  bgSecondary: '#28292e',
  bgHover: '#1e1f23ff',
  fg: '#ffffff',
  fgSecondary: 'rgba(255, 255, 255, 0.6)',
  accent: '#7444ff',
  accentHover: '#8855ff',
  border: 'rgba(255, 255, 255, 0.08)',
  colorSelectorBorder: 'rgba(255, 255, 255, 0.2)',
};

/**
 * DebugPane - Tweakpane wrapper with DebugGUI-compatible API
 */
export default class DebugPane {
  static instance = null;

  constructor(options = {}) {
    if (DebugPane.instance) {
      return DebugPane.instance;
    }

    this.pane = null;
    this.folders = new Map();
    this.controllers = new Map();
    this.monitors = new Map();
    this.styleElement = null;
    this.isDebugMode = options.isDebugMode !== false; // Default to true for backward compatibility

    this.options = {
      title: options.title || (this.isDebugMode ? 'Debug' : 'Customize Theme'),
      expanded: options.expanded !== undefined ? options.expanded : this.isDebugMode, // Closed in theme mode, open in debug mode
      container: options.container || null,
    };

    DebugPane.instance = this;
    this._initializePane();
  }

  _initializePane() {
    const paneOptions = {
      title: this.options.title,
      expanded: this.options.expanded,
    };

    if (this.options.container) {
      paneOptions.container = this.options.container;
    }

    this.pane = new Pane(paneOptions);
    this.pane.element.classList.add('debug-pane');
    this._injectStyles();
  }

  _injectStyles() {
    if (this.styleElement) return;

    this.styleElement = document.createElement('style');
    this.styleElement.id = 'debug-pane-theme';
    document.head.appendChild(this.styleElement);

    this.styleElement.textContent = `
      .debug-pane {
        position: fixed !important;
        top: 8px !important;
        right: 8px !important;
        width: 280px !important;
        max-height: calc(100vh - 16px) !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        z-index: 10000;
        
        /* Scrollbar styling */
        scrollbar-width: thin;
        scrollbar-color: ${THEME.accent} transparent;
        
        /* Theme variables */
        --tp-base-background-color: ${THEME.bg};
        --tp-base-shadow-color: rgba(0, 0, 0, 0.4);
        --tp-button-background-color: ${THEME.accent};
        --tp-button-background-color-active: ${THEME.accent};
        --tp-button-background-color-focus: ${THEME.accentHover};
        --tp-button-background-color-hover: ${THEME.accentHover};
        --tp-button-foreground-color: ${THEME.fg};
        --tp-container-background-color: ${THEME.bgSecondary};
        --tp-container-background-color-active: ${THEME.bgHover};
        --tp-container-background-color-focus: ${THEME.bgHover};
        --tp-container-background-color-hover: ${THEME.bgHover};
        --tp-container-foreground-color: ${THEME.fg};
        --tp-groove-foreground-color: ${THEME.border};
        --tp-input-background-color: ${THEME.bgSecondary};
        --tp-input-background-color-active: ${THEME.bgHover};
        --tp-input-background-color-focus: ${THEME.bgHover};
        --tp-input-background-color-hover: ${THEME.bgHover};
        --tp-input-foreground-color: ${THEME.fg};
        --tp-label-foreground-color: ${THEME.fgSecondary};
        --tp-monitor-background-color: ${THEME.bgSecondary};
        --tp-monitor-foreground-color: ${THEME.accent};
      }
      
      .debug-pane::-webkit-scrollbar {
        width: 4px;
      }
      
      .debug-pane::-webkit-scrollbar-track {
        background: transparent;
      }
      
      .debug-pane::-webkit-scrollbar-thumb {
        background: ${THEME.accent};
        border-radius: 2px;
      }
      
      .debug-pane .tp-rotv {
        border: 1px solid ${THEME.border};
        border-radius: 6px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        background: ${THEME.bg};
      }
      
      .debug-pane .tp-rotv_t {
        color: ${THEME.fg};
        font-weight: 500;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      
      .debug-pane .tp-fldv_t {
        color: ${THEME.fg};
        font-weight: 500;
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.3px;
      }
      
      .debug-pane .tp-lblv_l {
        color: ${THEME.fgSecondary};
        font-size: 10px;
      }
      
      .debug-pane .tp-ckbv_m {
        background: ${THEME.accent} !important;
      }
      
      .debug-pane .tp-txtv_i,
      .debug-pane .tp-lstv_s {
        background: ${THEME.bgSecondary};
        border: 1px solid ${THEME.border};
        color: ${THEME.fg};
        font-size: 11px;
      }
      
      .debug-pane .tp-btnv_b {
        background: ${THEME.accent};
        color: ${THEME.fg};
        font-weight: 500;
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        border-radius: 3px;
      }
      
      .debug-pane .tp-btnv_b:hover {
        background: ${THEME.accentHover};
      }
      
      .debug-pane .tp-fldv_c {
        border-left: 1px solid ${THEME.border};
      }
      
      .debug-pane .tp-sprv_r {
        background: ${THEME.border};
      }
      
      .debug-pane .tp-grlv_g {
        border-color: ${THEME.border};
      }
      
      .debug-pane .tp-colswv_sw {
        border: 1px solid ${THEME.colorSelectorBorder};
      }
    `;
  }

  /**
   * Get or create a folder by name
   */
  addFolder(name, options = {}) {
    if (!this.folders.has(name)) {
      // In non-debug mode (theme mode), expand all folders by default
      const shouldExpand = !this.isDebugMode || options.expanded || false;
      const folder = this.pane.addFolder({
        title: name,
        expanded: shouldExpand,
      });
      this.folders.set(name, folder);
    }
    return this.folders.get(name);
  }

  /**
   * Add a control binding - auto-detects type based on value
   * Compatible with DebugGUI.add()
   * @param {boolean} isThemeControl - Whether this is a theme/color control (shown in non-debug mode)
   */
  add(targetObject, targetProperty, options = {}, folderName = null, isThemeControl = false) {
    try {
      // In non-debug mode, only show theme controls
      if (!this.isDebugMode && !isThemeControl) {
        return null;
      }

      const target = folderName ? this.addFolder(folderName) : this.pane;
      const value = targetObject[targetProperty];
      const label = options.label || targetProperty;

      if (this._isVector(value)) {
        return this._addVectorBinding(
          target,
          targetObject,
          targetProperty,
          value,
          options,
          label
        );
      }

      if (options.options) {
        return this._addSelectBinding(
          target,
          targetObject,
          targetProperty,
          options,
          label
        );
      }

      if (this._isColor(value, options)) {
        return this._addColorBinding(
          target,
          targetObject,
          targetProperty,
          options,
          label
        );
      }

      if (typeof value === 'boolean') {
        return this._addBooleanBinding(
          target,
          targetObject,
          targetProperty,
          options,
          label
        );
      }

      if (typeof value === 'number') {
        return this._addNumberBinding(
          target,
          targetObject,
          targetProperty,
          options,
          label
        );
      }

      if (typeof value === 'string' && !options.color) {
        return this._addStringBinding(
          target,
          targetObject,
          targetProperty,
          options,
          label
        );
      }

      return this._addGenericBinding(
        target,
        targetObject,
        targetProperty,
        options,
        label
      );
    } catch (error) {
      console.error(`DebugPane: Failed to add "${targetProperty}"`, error);
      return null;
    }
  }

  _isVector(value) {
    if (!value || typeof value !== 'object') return false;
    if (value instanceof THREE.Vector2 || value instanceof THREE.Vector3)
      return true;
    return 'x' in value && 'y' in value;
  }

  _isColor(value, options) {
    if (options.color) return true;
    if (value instanceof THREE.Color) return true;
    if (typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value))
      return true;
    return false;
  }

  _addVectorBinding(
    target,
    targetObject,
    targetProperty,
    value,
    options,
    label
  ) {
    const vecFolder = target.addFolder({ title: label, expanded: true });
    const axes = ['x', 'y'];
    if ('z' in value) axes.push('z');

    const bindings = [];
    axes.forEach((axis) => {
      const binding = vecFolder.addBinding(value, axis, {
        min: options.min ?? -1,
        max: options.max ?? 1,
        step: options.step ?? 0.01,
        label: axis.toUpperCase(),
      });

      if (typeof options.onChange === 'function') {
        binding.on('change', () => {
          try {
            options.onChange(value);
          } catch (e) {
            console.warn(e);
          }
        });
      }
      bindings.push(binding);
    });

    this.controllers.set(`${targetProperty}_vector`, {
      folder: vecFolder,
      bindings,
    });
    return vecFolder;
  }

  _addSelectBinding(target, targetObject, targetProperty, options, label) {
    let selectOptions = options.options;
    if (Array.isArray(selectOptions)) {
      selectOptions = selectOptions.reduce((acc, opt) => {
        acc[opt] = opt;
        return acc;
      }, {});
    }

    const binding = target.addBinding(targetObject, targetProperty, {
      label,
      options: selectOptions,
    });
    if (typeof options.onChange === 'function') {
      binding.on('change', (ev) => options.onChange(ev.value));
    }
    this.controllers.set(`${targetProperty}_select`, binding);
    return binding;
  }

  _addColorBinding(target, targetObject, targetProperty, options, label) {
    const value = targetObject[targetProperty];

    if (value instanceof THREE.Color) {
      const colorProxy = { color: '#' + value.getHexString() };
      const binding = target.addBinding(colorProxy, 'color', {
        label,
        view: 'color',
      });
      binding.on('change', (ev) => {
        value.set(ev.value);
        if (typeof options.onChange === 'function') options.onChange(value);
      });
      this.controllers.set(`${targetProperty}_color`, binding);
      return binding;
    }

    const binding = target.addBinding(targetObject, targetProperty, {
      label,
      view: 'color',
    });
    if (typeof options.onChange === 'function') {
      binding.on('change', (ev) => options.onChange(ev.value));
    }
    this.controllers.set(`${targetProperty}_color`, binding);
    return binding;
  }

  _addBooleanBinding(target, targetObject, targetProperty, options, label) {
    const binding = target.addBinding(targetObject, targetProperty, { label });
    if (typeof options.onChange === 'function') {
      binding.on('change', (ev) => options.onChange(ev.value));
    }
    this.controllers.set(`${targetProperty}_bool`, binding);
    return binding;
  }

  _addNumberBinding(target, targetObject, targetProperty, options, label) {
    const bindingOptions = { label };
    if (options.min !== undefined) bindingOptions.min = options.min;
    if (options.max !== undefined) bindingOptions.max = options.max;
    if (options.step !== undefined) bindingOptions.step = options.step;

    const binding = target.addBinding(
      targetObject,
      targetProperty,
      bindingOptions
    );
    if (typeof options.onChange === 'function') {
      binding.on('change', (ev) => options.onChange(ev.value));
    }
    this.controllers.set(`${targetProperty}_number`, binding);
    return binding;
  }

  _addStringBinding(target, targetObject, targetProperty, options, label) {
    const binding = target.addBinding(targetObject, targetProperty, { label });
    if (typeof options.onChange === 'function') {
      binding.on('change', (ev) => options.onChange(ev.value));
    }
    this.controllers.set(`${targetProperty}_string`, binding);
    return binding;
  }

  _addGenericBinding(target, targetObject, targetProperty, options, label) {
    const binding = target.addBinding(targetObject, targetProperty, { label });
    if (typeof options.onChange === 'function') {
      binding.on('change', (ev) => options.onChange(ev.value));
    }
    this.controllers.set(`${targetProperty}_generic`, binding);
    return binding;
  }

  /**
   * Add a monitor binding (Tweakpane-specific)
   */
  addMonitor(targetObject, targetProperty, options = {}, folderName = null) {
    try {
      const target = folderName ? this.addFolder(folderName) : this.pane;
      const label = options.label || targetProperty;

      const monitorOptions = { label, readonly: true };
      if (options.graph) {
        monitorOptions.view = 'graph';
        if (options.min !== undefined) monitorOptions.min = options.min;
        if (options.max !== undefined) monitorOptions.max = options.max;
      }
      if (options.interval) monitorOptions.interval = options.interval;
      if (options.rows) monitorOptions.rows = options.rows;

      const monitor = target.addBinding(
        targetObject,
        targetProperty,
        monitorOptions
      );
      this.monitors.set(`${targetProperty}_monitor`, monitor);
      return monitor;
    } catch (error) {
      console.error(
        `DebugPane: Failed to add monitor "${targetProperty}"`,
        error
      );
      return null;
    }
  }

  /**
   * Add a button
   */
  addButton(options, folderName = null) {
    try {
      const target = folderName ? this.addFolder(folderName) : this.pane;
      const button = target.addButton({
        title: options.label || options.title || 'Button',
      });
      if (typeof options.onClick === 'function') {
        button.on('click', options.onClick);
      }
      return button;
    } catch (error) {
      console.error('DebugPane: Failed to add button', error);
      return null;
    }
  }

  /**
   * Add a separator
   */
  addSeparator(folderName = null) {
    const target = folderName ? this.addFolder(folderName) : this.pane;
    return target.addBlade({ view: 'separator' });
  }

  /**
   * Add a 2D point control
   */
  addPoint2D(targetObject, targetProperty, options = {}, folderName = null) {
    try {
      const target = folderName ? this.addFolder(folderName) : this.pane;
      const binding = target.addBinding(targetObject, targetProperty, {
        label: options.label || targetProperty,
        x: {
          min: options.min ?? -1,
          max: options.max ?? 1,
          step: options.step ?? 0.01,
        },
        y: {
          min: options.min ?? -1,
          max: options.max ?? 1,
          step: options.step ?? 0.01,
        },
      });
      if (typeof options.onChange === 'function') {
        binding.on('change', (ev) => options.onChange(ev.value));
      }
      return binding;
    } catch (error) {
      console.error(
        `DebugPane: Failed to add Point2D "${targetProperty}"`,
        error
      );
      return null;
    }
  }

  /**
   * Add tabs
   */
  addTabs(options, folderName = null) {
    try {
      const target = folderName ? this.addFolder(folderName) : this.pane;
      return target.addTab({
        pages: options.pages || [{ title: 'Tab 1' }, { title: 'Tab 2' }],
      });
    } catch (error) {
      console.error('DebugPane: Failed to add tabs', error);
      return null;
    }
  }

  refresh() {
    this.pane.refresh();
  }

  setEnabled(enabled) {
    if (this.pane?.element) {
      this.pane.element.style.display = enabled ? 'block' : 'none';
    }
  }

  toggle() {
    if (this.pane?.element) {
      const isVisible = this.pane.element.style.display !== 'none';
      this.setEnabled(!isVisible);
      return !isVisible;
    }
    return false;
  }

  setExpanded(expanded) {
    if (this.pane) this.pane.expanded = expanded;
  }
  getRawPane() {
    return this.pane;
  }
  getFolder(name) {
    return this.folders.get(name);
  }

  removeFolder(name) {
    const folder = this.folders.get(name);
    if (folder) {
      folder.dispose();
      this.folders.delete(name);
      return true;
    }
    return false;
  }

  exportState() {
    return this.pane.exportState();
  }
  importState(state) {
    this.pane.importState(state);
  }

  static getInstance() {
    if (!DebugPane.instance) DebugPane.instance = new DebugPane();
    return DebugPane.instance;
  }

  static destroy() {
    if (DebugPane.instance) {
      if (DebugPane.instance.pane) DebugPane.instance.pane.dispose();
      if (DebugPane.instance.styleElement)
        DebugPane.instance.styleElement.remove();
      DebugPane.instance.folders.clear();
      DebugPane.instance.controllers.clear();
      DebugPane.instance.monitors.clear();
      DebugPane.instance = null;
    }
  }

  dispose() {
    DebugPane.destroy();
  }
}

/**
 * DebugManager - Factory for selecting between DebugGUI and DebugPane
 */
export class DebugManager {
  static instance = null;

  constructor(options = {}) {
    if (DebugManager.instance) return DebugManager.instance;

    this.engine = options.engine || 'lil-gui';
    this.debugInstance = null;
    DebugManager.instance = this;
    this._initialize(options);
  }

  async _initialize(options) {
    if (this.engine === 'tweakpane') {
      this.debugInstance = new DebugPane({
        title: options.title,
        expanded: options.expanded,
      });
    } else {
      const { default: DebugGUI } = await import('./DebugGUI.class.js');
      this.debugInstance = new DebugGUI();
    }
  }

  getInstance() {
    return this.debugInstance;
  }
  add(...args) {
    return this.debugInstance?.add(...args);
  }
  addFolder(...args) {
    return this.debugInstance?.addFolder(...args);
  }

  addMonitor(...args) {
    if (this.engine === 'tweakpane' && this.debugInstance?.addMonitor) {
      return this.debugInstance.addMonitor(...args);
    }
    console.warn('DebugManager: addMonitor requires Tweakpane engine');
    return null;
  }

  addButton(...args) {
    if (this.engine === 'tweakpane' && this.debugInstance?.addButton) {
      return this.debugInstance.addButton(...args);
    }
    console.warn('DebugManager: addButton requires Tweakpane engine');
    return null;
  }

  setEnabled(enabled) {
    return this.debugInstance?.setEnabled(enabled);
  }
  getEngine() {
    return this.engine;
  }
  isTweakpane() {
    return this.engine === 'tweakpane';
  }
  isLilGui() {
    return this.engine === 'lil-gui';
  }

  static getInstance() {
    if (!DebugManager.instance) DebugManager.instance = new DebugManager();
    return DebugManager.instance;
  }

  static destroy() {
    if (DebugManager.instance) {
      if (DebugManager.instance.engine === 'tweakpane') {
        DebugPane.destroy();
      } else {
        import('./DebugGUI.class.js').then(({ default: DebugGUI }) =>
          DebugGUI.destroy()
        );
      }
      DebugManager.instance = null;
    }
  }
}

export { THEME };
