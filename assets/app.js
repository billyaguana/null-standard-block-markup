/* global wp */
/**
 * Null Standard Block Markup Generator.
 *
 * Builds a form from a core block's own supports + attributes, then uses
 * wp.blocks.createBlock() + wp.blocks.serialize() so the output is exactly
 * what the editor would save.
 */
( function () {
	'use strict';

	const { blocks, blockLibrary, domReady } = wp;
	const DATA = window.NSBM || {};

	// Attributes handled by the support sections, not the "Block attributes" section.
	const HANDLED_ATTRS = [
		'className', 'style', 'backgroundColor', 'textColor', 'gradient', 'fontSize',
		'fontFamily', 'borderColor', 'layout', 'align', 'anchor', 'lock', 'metadata',
		'shadow', 'allowedBlocks', 'templateLock',
	];

	const EXCLUDED_BLOCKS = [ 'core/missing', 'core/freeform', 'core/legacy-widget', 'core/widget-group', 'core/block' ];

	/*
	 * Allowed values for core attributes that block.json types as a plain
	 * string (no "enum"). The editor hard-codes these in its sidebar UI.
	 * A string = a list from window.NSBM (site-specific). { free: true } =
	 * suggestions only, any value allowed.
	 */
	const TAG_SECTION = [ 'div', 'header', 'main', 'section', 'article', 'aside', 'footer' ];
	const ASPECT = [ 'auto', '1', '4/3', '3/4', '3/2', '2/3', '16/9', '9/16' ];
	const ARROWS = [ 'none', 'arrow', 'chevron' ];
	const DATE_FORMATS = { free: true, values: [ 'F j, Y', 'M j, Y', 'j F Y', 'Y-m-d', 'd/m/Y', 'm/d/Y', 'F Y' ] };

	const KNOWN = {
		'*.linkTarget': [ '_self', '_blank' ],
		'*.sizeSlug': 'imageSizes',
		'*.textAlign': [ 'left', 'center', 'right' ],
		'*.gradient': 'gradients',
		'core/accordion.iconPosition': [ 'left', 'right' ],
		'core/archives.type': [ 'yearly', 'monthly', 'weekly', 'daily' ],
		'core/button.type': [ 'button', 'submit', 'reset' ],
		'core/button.backgroundColor': 'colors',
		'core/button.textColor': 'colors',
		'core/categories.taxonomy': 'taxonomies',
		'core/column.verticalAlignment': [ 'top', 'center', 'bottom', 'stretch' ],
		'core/columns.verticalAlignment': [ 'top', 'center', 'bottom' ],
		'core/comment-date.format': DATE_FORMATS,
		'core/comments.tagName': [ 'div', 'section', 'aside' ],
		'core/comments-pagination.paginationArrow': ARROWS,
		'core/cover.backgroundType': [ 'image', 'video' ],
		'core/cover.contentPosition': [ 'top left', 'top center', 'top right', 'center left', 'center center', 'center right', 'bottom left', 'bottom center', 'bottom right' ],
		'core/cover.overlayColor': 'colors',
		'core/cover.tagName': TAG_SECTION,
		'core/gallery.aspectRatio': ASPECT,
		'core/gallery.linkTarget': [ '_self', '_blank' ],
		'core/gallery.linkTo': [ 'none', 'media', 'attachment' ],
		'core/group.tagName': TAG_SECTION,
		'core/image.aspectRatio': ASPECT,
		'core/image.linkDestination': [ 'none', 'media', 'attachment', 'custom' ],
		'core/image.scale': [ 'cover', 'contain', 'fill' ],
		'core/latest-posts.displayPostContentRadio': [ 'excerpt', 'full_post' ],
		'core/latest-posts.featuredImageSizeSlug': 'imageSizes',
		'core/latest-posts.order': [ 'desc', 'asc' ],
		'core/latest-posts.orderBy': [ 'date', 'title' ],
		'core/list.type': [ 'decimal', 'upper-alpha', 'lower-alpha', 'upper-roman', 'lower-roman' ],
		'core/media-text.linkDestination': [ 'none', 'media', 'attachment', 'custom' ],
		'core/media-text.mediaPosition': [ 'left', 'right' ],
		'core/media-text.mediaSizeSlug': 'imageSizes',
		'core/media-text.mediaType': [ 'image', 'video' ],
		'core/media-text.verticalAlignment': [ 'top', 'center', 'bottom' ],
		'core/navigation.backgroundColor': 'colors',
		'core/navigation.icon': [ 'handle', 'menu' ],
		'core/navigation.overlayBackgroundColor': 'colors',
		'core/navigation.overlayMenu': [ 'mobile', 'always', 'never' ],
		'core/navigation.overlayTextColor': 'colors',
		'core/navigation.textColor': 'colors',
		'core/navigation-link.kind': [ 'custom', 'post-type', 'taxonomy' ],
		'core/navigation-submenu.kind': [ 'custom', 'post-type', 'taxonomy' ],
		'core/pattern.slug': 'patterns',
		'core/playlist.order': [ 'asc', 'desc' ],
		'core/playlist.type': [ 'audio', 'video' ],
		'core/post-date.format': DATE_FORMATS,
		'core/post-featured-image.aspectRatio': ASPECT,
		'core/post-featured-image.overlayColor': 'colors',
		'core/post-featured-image.scale': [ 'cover', 'contain', 'fill' ],
		'core/post-navigation-link.arrow': ARROWS,
		'core/post-navigation-link.taxonomy': 'taxonomies',
		'core/post-navigation-link.type': [ 'next', 'previous' ],
		'core/post-terms.term': 'taxonomies',
		'core/post-time-to-read.displayMode': [ 'time', 'words' ],
		'core/query.tagName': [ 'div', 'main', 'section', 'aside' ],
		'core/query-pagination.paginationArrow': ARROWS,
		'core/query-title.type': [ 'archive', 'search', 'post-type' ],
		'core/query-total.displayType': [ 'total-results', 'range-display' ],
		'core/rss.blockLayout': [ 'list', 'grid' ],
		'core/search.buttonPosition': [ 'button-outside', 'button-inside', 'no-button', 'button-only' ],
		'core/search.widthUnit': [ 'px', '%' ],
		'core/separator.opacity': [ 'alpha-channel', 'css' ],
		'core/social-links.iconBackgroundColor': 'colors',
		'core/social-links.iconColor': 'colors',
		'core/social-links.size': [ 'has-small-icon-size', 'has-normal-icon-size', 'has-large-icon-size', 'has-huge-icon-size' ],
		'core/tag-cloud.taxonomy': 'taxonomies',
		'core/template-part.area': 'areas',
		'core/template-part.slug': 'templateParts',
		'core/template-part.tagName': TAG_SECTION,
		'core/terms-query.tagName': [ 'div', 'main', 'section', 'aside' ],
	};

	function knownValues( blockName, key ) {
		const spec = KNOWN[ blockName + '.' + key ] || KNOWN[ '*.' + key ];
		if ( ! spec ) {
			return null;
		}
		const free = !! spec.free;
		const list = free ? spec.values : spec;
		const source = typeof list === 'string' ? DATA[ list ] || [] : list;
		const options = source.map( ( item ) => {
			if ( typeof item !== 'object' ) {
				return { value: item, label: item };
			}
			const value = item.value !== undefined ? item.value : item.slug;
			const label = item.label || ( item.name ? `${ item.name } — ${ value }` : value );
			return { value, label };
		} );
		return options.length ? { options, free, dynamic: typeof list === 'string' } : null;
	}

	let datalistCount = 0;

	let collectors = [];
	let currentBlock = null;
	let formEl = null;
	const out = {};

	/* ---------------------------------------------------------------- helpers */

	function el( tag, props, ...children ) {
		const node = document.createElement( tag );
		Object.entries( props || {} ).forEach( ( [ key, val ] ) => {
			if ( val === undefined || val === null || val === false ) {
				return;
			}
			if ( key.startsWith( 'on' ) && typeof val === 'function' ) {
				node.addEventListener( key.slice( 2 ).toLowerCase(), val );
			} else if ( key === 'className' ) {
				node.className = val;
			} else if ( key === 'text' ) {
				node.textContent = val;
			} else {
				node.setAttribute( key, val === true ? '' : val );
			}
		} );
		children.flat().forEach( ( child ) => {
			if ( child === null || child === undefined || child === false ) {
				return;
			}
			node.append( child instanceof Node ? child : document.createTextNode( String( child ) ) );
		} );
		return node;
	}

	function setPath( obj, path, value ) {
		const keys = path.split( '.' );
		let cur = obj;
		keys.slice( 0, -1 ).forEach( ( key ) => {
			if ( typeof cur[ key ] !== 'object' || cur[ key ] === null ) {
				cur[ key ] = {};
			}
			cur = cur[ key ];
		} );
		cur[ keys[ keys.length - 1 ] ] = value;
	}

	function deepMerge( target, source ) {
		Object.keys( source ).forEach( ( key ) => {
			const val = source[ key ];
			if ( val && typeof val === 'object' && ! Array.isArray( val ) ) {
				if ( ! target[ key ] || typeof target[ key ] !== 'object' ) {
					target[ key ] = {};
				}
				deepMerge( target[ key ], val );
			} else {
				target[ key ] = val;
			}
		} );
		return target;
	}

	function shorten( str, max = 28 ) {
		return str.length > max ? str.slice( 0, max - 1 ) + '…' : str;
	}

	/* ---------------------------------------------------------------- controls */

	function select( options, placeholder = '— default —' ) {
		const node = el( 'select', { onChange: update } );
		const ph = el( 'option', { text: placeholder } );
		ph.value = '';
		node.append( ph );
		options.forEach( ( opt ) => {
			const value = typeof opt === 'object' ? opt.value : opt;
			const label = typeof opt === 'object' ? opt.label : opt;
			const o = el( 'option', { text: label } );
			o.value = value;
			node.append( o );
		} );
		return node;
	}

	function input( type = 'text', placeholder = '' ) {
		return el( 'input', { type, placeholder, className: 'regular-text', onInput: update } );
	}

	function textarea( rows = 3, placeholder = '', code = false ) {
		return el( 'textarea', { rows, placeholder, className: code ? 'large-text code' : 'large-text', onInput: update } );
	}

	/**
	 * Text input with suggestions (any value allowed).
	 */
	function datalistInput( options ) {
		const id = 'nsbm-dl-' + ++datalistCount;
		const node = el( 'input', { type: 'text', list: id, placeholder: 'Pick or type…', className: 'regular-text', onInput: update } );
		const list = el( 'datalist', { id } );
		options.forEach( ( o ) => {
			const opt = el( 'option', { label: o.label } );
			opt.value = o.value;
			list.append( opt );
		} );
		document.body.append( list );
		return node;
	}

	function field( label, control, help ) {
		return el(
			'div',
			{ className: control && control.tagName === 'TEXTAREA' ? 'nsbm-field nsbm-wide' : 'nsbm-field' },
			el( 'label', {}, el( 'span', { className: 'nsbm-label', text: label } ), control ),
			help ? el( 'p', { className: 'description', text: help } ) : null
		);
	}

	function section( title, ...fields ) {
		const items = fields.flat().filter( Boolean );
		if ( ! items.length ) {
			return null;
		}
		return el( 'details', { className: 'nsbm-section', open: true }, el( 'summary', { text: title } ), el( 'div', { className: 'nsbm-grid' }, ...items ) );
	}

	/**
	 * A titled, full-width row of small side-by-side fields (e.g. padding top/right/bottom/left).
	 */
	function fieldRow( title, ...fields ) {
		const items = fields.flat().filter( Boolean );
		if ( ! items.length ) {
			return null;
		}
		return el(
			'div',
			{ className: 'nsbm-row nsbm-wide' },
			el( 'div', { className: 'nsbm-row-title', text: title } ),
			el( 'div', { className: 'nsbm-row-fields' }, ...items )
		);
	}

	/**
	 * A control whose (non-empty) value is written to one attribute path.
	 */
	function pathField( label, control, path, parse ) {
		collectors.push( ( attrs ) => {
			const raw = control.value.trim();
			if ( raw === '' ) {
				return;
			}
			setPath( attrs, path, parse ? parse( raw ) : raw );
		} );
		return field( label, control );
	}

	/**
	 * Preset dropdown (from theme.json) with an optional "Custom value…" input.
	 */
	function presetControl( label, presets, { onPreset, onCustom, custom = true } ) {
		const options = ( presets || [] ).map( ( p ) => ( {
			value: 'preset:' + p.slug,
			label: `${ p.name } — ${ p.slug }${ p.value ? ' (' + shorten( p.value ) + ')' : '' }${ p.origin === 'default' ? ' [core]' : '' }`,
		} ) );
		if ( custom ) {
			options.push( { value: 'custom', label: 'Custom value…' } );
		}

		const sel = select( options, '— none —' );
		const customInput = input( 'text', 'Custom value, e.g. 2rem · #111111 · 60vh' );
		customInput.hidden = true;
		sel.addEventListener( 'change', () => {
			customInput.hidden = sel.value !== 'custom';
		} );

		collectors.push( ( attrs ) => {
			if ( sel.value.startsWith( 'preset:' ) ) {
				onPreset( attrs, sel.value.slice( 7 ) );
			} else if ( sel.value === 'custom' && customInput.value.trim() && onCustom ) {
				onCustom( attrs, customInput.value.trim() );
			}
		} );

		return field( label, el( 'span', { className: 'nsbm-inline' }, sel, customInput ) );
	}

	function colorControl( label, attrKey, stylePath ) {
		return presetControl( label, DATA.colors, {
			onPreset: ( attrs, slug ) => {
				if ( attrKey ) {
					attrs[ attrKey ] = slug;
				} else {
					setPath( attrs, stylePath, 'var:preset|color|' + slug );
				}
			},
			onCustom: ( attrs, val ) => setPath( attrs, stylePath, val ),
		} );
	}

	function spacingControl( label, path ) {
		return presetControl( label, DATA.spacing, {
			onPreset: ( attrs, slug ) => setPath( attrs, path, 'var:preset|spacing|' + slug ),
			onCustom: ( attrs, val ) => setPath( attrs, path, val ),
		} );
	}

	/* ---------------------------------------------------------------- sections */

	function blockInfo( type ) {
		const parents = [].concat( type.parent || [], type.ancestor || [] );
		return el(
			'div',
			{ className: 'nsbm-info' },
			el( 'p', {}, el( 'code', { text: 'wp:' + type.name.replace( 'core/', '' ) } ), ' ', typeof type.description === 'string' ? type.description : '' ),
			parents.length ? el( 'p', { className: 'nsbm-warn', text: 'Must be placed inside: ' + parents.join( ', ' ) } ) : null
		);
	}

	function styleSection( name, supports ) {
		let styles = [];
		try {
			styles = ( wp.data.select( blocks.store ).getBlockStyles( name ) || [] ).filter( ( s ) => ! s.isDefault );
		} catch ( e ) {
			styles = [];
		}
		const styleSel = styles.length
			? select( styles.map( ( s ) => ( { value: s.name, label: `${ s.label } (is-style-${ s.name })` } ) ) )
			: null;
		const classInput = supports.customClassName === false ? null : input( 'text', 'my-class another-class' );

		collectors.push( ( attrs ) => {
			const list = [];
			if ( styleSel && styleSel.value ) {
				list.push( 'is-style-' + styleSel.value );
			}
			if ( classInput && classInput.value.trim() ) {
				list.push( classInput.value.trim() );
			}
			if ( list.length ) {
				attrs.className = list.join( ' ' );
			}
		} );

		return section(
			'Style & class',
			styleSel ? field( 'Block style', styleSel ) : null,
			classInput ? field( 'Additional CSS class(es)', classInput ) : null
		);
	}

	function attributesSection( type ) {
		const fields = [];

		Object.entries( type.attributes || {} ).forEach( ( [ key, def ] ) => {
			if ( HANDLED_ATTRS.includes( key ) || def.role === 'local' || def.source === 'query' ) {
				return;
			}

			const kind = Array.isArray( def.type ) ? def.type[ 0 ] : def.type;
			const known = Array.isArray( def.enum ) ? null : knownValues( type.name, key );
			let control;
			let parse = ( v ) => v;
			let knownHelp = null;

			if ( known ) {
				control = known.free ? datalistInput( known.options ) : select( known.options );
				if ( known.free ) {
					knownHelp = 'Pick a suggestion or type your own.';
				} else if ( known.dynamic ) {
					knownHelp = 'Values from this site.';
				}
			} else if ( Array.isArray( def.enum ) ) {
				control = select( def.enum.map( String ) );
				parse = ( v ) => def.enum.find( ( e ) => String( e ) === v );
			} else if ( kind === 'boolean' ) {
				control = select( [ 'true', 'false' ] );
				parse = ( v ) => v === 'true';
			} else if ( kind === 'number' || kind === 'integer' ) {
				control = input( 'number' );
				parse = Number;
			} else if ( kind === 'object' || kind === 'array' ) {
				control = textarea( 3, kind === 'array' ? '[ ]' : '{ }', true );
				parse = ( v ) => JSON.parse( v );
			} else if ( def.source === 'html' || def.source === 'rich-text' || kind === 'rich-text' ) {
				control = textarea( 2 );
			} else {
				control = input( 'text' );
			}

			collectors.push( ( attrs, errors ) => {
				const raw = control.value.trim();
				if ( raw === '' ) {
					return;
				}
				try {
					attrs[ key ] = parse( raw );
				} catch ( e ) {
					errors.push( `${ key }: invalid JSON` );
				}
			} );

			const defaultNote = def.default !== undefined ? ` (default: ${ JSON.stringify( def.default ) })` : '';
			const help = def.source ? `Saved in the HTML, not the comment (source: ${ def.source }).` : knownHelp;
			fields.push( field( key + defaultNote, control, help ) );
		} );

		return section( 'Block attributes', fields );
	}

	function layoutSection( name, supports ) {
		const conf = supports.layout || supports.__experimentalLayout;
		if ( ! conf ) {
			return null;
		}

		const c = typeof conf === 'object' ? conf : {};
		const def = c.default || {};
		const defaultType = def.type || 'flow';

		// Allowed types: the default, all four when switching is allowed, plus any used by variations (Row/Stack/Grid).
		const types = new Set( [ defaultType ] );
		if ( c.allowSwitching ) {
			[ 'flow', 'constrained', 'flex', 'grid' ].forEach( ( t ) => types.add( t ) );
		}
		( blocks.getBlockVariations( name ) || [] ).forEach( ( v ) => {
			if ( v.attributes && v.attributes.layout && v.attributes.layout.type ) {
				types.add( v.attributes.layout.type );
			}
		} );

		const typeSel = select( [ ...types ], `— default (${ defaultType }) —` );
		const box = el( 'div', { className: 'nsbm-sub nsbm-wide nsbm-row-fields' } );
		let sub = [];

		function renderSub() {
			box.innerHTML = '';
			sub = [];
			const t = typeSel.value || defaultType;
			const add = ( key, control, help ) => {
				sub.push( [ key, control ] );
				box.append( field( key, control, help ) );
			};

			if ( t === 'constrained' ) {
				if ( c.allowCustomContentAndWideSize !== false ) {
					add( 'contentSize', input( 'text', DATA.layout && DATA.layout.contentSize ? `theme: ${ DATA.layout.contentSize }` : 'e.g. 720px' ) );
					add( 'wideSize', input( 'text', DATA.layout && DATA.layout.wideSize ? `theme: ${ DATA.layout.wideSize }` : 'e.g. 1200px' ) );
				}
				if ( c.allowJustification !== false ) {
					add( 'justifyContent', select( [ 'left', 'center', 'right' ] ) );
				}
			} else if ( t === 'flex' ) {
				if ( c.allowOrientation !== false ) {
					add( 'orientation', select( [ 'horizontal', 'vertical' ] ), def.orientation ? `Block default: ${ def.orientation }` : 'Default: horizontal' );
				}
				add( 'flexWrap', select( [ 'wrap', 'nowrap' ] ), 'Default: wrap' );
				if ( c.allowJustification !== false ) {
					add( 'justifyContent', select( [ 'left', 'center', 'right', 'space-between', 'stretch' ] ), 'stretch only applies to vertical' );
				}
				if ( c.allowVerticalAlignment !== false ) {
					add( 'verticalAlignment', select( [ 'top', 'center', 'bottom', 'stretch', 'space-between' ] ) );
				}
			} else if ( t === 'grid' ) {
				add( 'columnCount', input( 'number', 'e.g. 3' ), 'Fixed number of columns' );
				add( 'minimumColumnWidth', input( 'text', 'e.g. 16rem' ), 'Auto-fit columns; leave columnCount empty' );
				add( 'rowCount', input( 'number' ) );
			} else {
				box.append( el( 'p', { className: 'description', text: 'Flow has no extra keys. Use Spacing → blockGap for the space between children.' } ) );
			}

			update();
		}

		typeSel.addEventListener( 'change', renderSub );
		renderSub();

		collectors.push( ( attrs ) => {
			const layout = {};
			if ( typeSel.value ) {
				layout.type = typeSel.value;
			}
			sub.forEach( ( [ key, control ] ) => {
				const raw = control.value.trim();
				if ( raw === '' ) {
					return;
				}
				layout[ key ] = control.type === 'number' ? Number( raw ) : raw;
			} );
			if ( Object.keys( layout ).length ) {
				if ( ! layout.type ) {
					layout.type = defaultType;
				}
				attrs.layout = layout;
			}
		} );

		return section( 'Layout', field( 'type', typeSel ), box );
	}

	function alignSection( supports ) {
		if ( ! supports.align ) {
			return null;
		}
		const options = Array.isArray( supports.align ) ? supports.align : [ 'left', 'center', 'right', 'wide', 'full' ];
		const control = select( options );
		collectors.push( ( attrs ) => {
			if ( control.value ) {
				attrs.align = control.value;
			}
		} );
		return section( 'Alignment', field( 'align', control, 'wide/full only work inside a constrained parent' ) );
	}

	function colorSection( supports ) {
		const color = supports.color;
		if ( ! color ) {
			return null;
		}
		const c = typeof color === 'object' ? color : {};
		const fields = [];

		if ( c.background !== false ) {
			fields.push( colorControl( 'Background', 'backgroundColor', 'style.color.background' ) );
		}
		if ( c.text !== false ) {
			fields.push( colorControl( 'Text', 'textColor', 'style.color.text' ) );
		}
		if ( c.gradients ) {
			fields.push(
				presetControl( 'Gradient', DATA.gradients, {
					onPreset: ( attrs, slug ) => {
						attrs.gradient = slug;
					},
					onCustom: ( attrs, val ) => setPath( attrs, 'style.color.gradient', val ),
				} )
			);
		}
		if ( c.link ) {
			fields.push( colorControl( 'Link', null, 'style.elements.link.color.text' ) );
		}
		if ( c.heading ) {
			fields.push( colorControl( 'Headings', null, 'style.elements.heading.color.text' ) );
		}
		if ( c.button ) {
			fields.push( colorControl( 'Button text', null, 'style.elements.button.color.text' ) );
			fields.push( colorControl( 'Button background', null, 'style.elements.button.color.background' ) );
		}

		return section( 'Color', fields );
	}

	function typographySection( supports ) {
		const t = supports.typography;
		if ( ! t ) {
			return null;
		}
		const has = ( key ) => t[ key ] || t[ '__experimental' + key.charAt( 0 ).toUpperCase() + key.slice( 1 ) ];
		const fields = [];

		if ( t.fontSize ) {
			fields.push(
				presetControl( 'Font size', DATA.fontSizes, {
					onPreset: ( attrs, slug ) => {
						attrs.fontSize = slug;
					},
					onCustom: ( attrs, val ) => setPath( attrs, 'style.typography.fontSize', val ),
				} )
			);
		}
		if ( has( 'fontFamily' ) ) {
			fields.push(
				presetControl( 'Font family', DATA.fontFamilies, {
					onPreset: ( attrs, slug ) => {
						attrs.fontFamily = slug;
					},
					custom: false,
				} )
			);
		}
		if ( t.lineHeight ) {
			fields.push( pathField( 'Line height', input( 'text', 'e.g. 1.6' ), 'style.typography.lineHeight' ) );
		}
		if ( has( 'fontWeight' ) ) {
			fields.push( pathField( 'Font weight', select( [ '100', '200', '300', '400', '500', '600', '700', '800', '900' ] ), 'style.typography.fontWeight' ) );
		}
		if ( has( 'fontStyle' ) ) {
			fields.push( pathField( 'Font style', select( [ 'normal', 'italic' ] ), 'style.typography.fontStyle' ) );
		}
		if ( has( 'letterSpacing' ) ) {
			fields.push( pathField( 'Letter spacing', input( 'text', 'e.g. 0.05em' ), 'style.typography.letterSpacing' ) );
		}
		if ( has( 'textTransform' ) ) {
			fields.push( pathField( 'Text transform', select( [ 'uppercase', 'lowercase', 'capitalize', 'none' ] ), 'style.typography.textTransform' ) );
		}
		if ( has( 'textDecoration' ) ) {
			fields.push( pathField( 'Text decoration', select( [ 'none', 'underline', 'line-through' ] ), 'style.typography.textDecoration' ) );
		}
		if ( t.textAlign ) {
			const opts = Array.isArray( t.textAlign ) ? t.textAlign : [ 'left', 'center', 'right' ];
			fields.push( pathField( 'Text align', select( opts ), 'style.typography.textAlign' ) );
		}

		return section( 'Typography', fields );
	}

	function sides( value ) {
		if ( value === true ) {
			return [ 'top', 'right', 'bottom', 'left' ];
		}
		if ( ! Array.isArray( value ) ) {
			return [];
		}
		const set = new Set();
		value.forEach( ( v ) => {
			if ( v === 'vertical' ) {
				set.add( 'top' );
				set.add( 'bottom' );
			} else if ( v === 'horizontal' ) {
				set.add( 'left' );
				set.add( 'right' );
			} else {
				set.add( v );
			}
		} );
		return [ 'top', 'right', 'bottom', 'left' ].filter( ( s ) => set.has( s ) );
	}

	function spacingSection( supports ) {
		const sp = supports.spacing;
		if ( ! sp ) {
			return null;
		}
		const padding = sides( sp.padding ).map( ( side ) => spacingControl( side, 'style.spacing.padding.' + side ) );
		const margin = sides( sp.margin ).map( ( side ) => spacingControl( side, 'style.spacing.margin.' + side ) );
		const gap = [];

		if ( sp.blockGap === true ) {
			gap.push( spacingControl( 'between children', 'style.spacing.blockGap' ) );
		} else if ( Array.isArray( sp.blockGap ) ) {
			gap.push( spacingControl( 'both axes', 'style.spacing.blockGap' ) );
			if ( sp.blockGap.includes( 'vertical' ) ) {
				gap.push( spacingControl( 'vertical (top)', 'style.spacing.blockGap.top' ) );
			}
			if ( sp.blockGap.includes( 'horizontal' ) ) {
				gap.push( spacingControl( 'horizontal (left)', 'style.spacing.blockGap.left' ) );
			}
		}

		return section( 'Spacing', fieldRow( 'Padding', padding ), fieldRow( 'Margin', margin ), fieldRow( 'blockGap', gap ) );
	}

	function dimensionsSection( supports ) {
		const d = supports.dimensions;
		if ( ! d ) {
			return null;
		}
		const fields = [];
		if ( d.minHeight ) {
			fields.push( pathField( 'Min height', input( 'text', 'e.g. 60vh' ), 'style.dimensions.minHeight' ) );
		}
		if ( d.aspectRatio ) {
			fields.push( pathField( 'Aspect ratio', select( [ '1', '4/3', '3/4', '3/2', '2/3', '16/9', '9/16' ] ), 'style.dimensions.aspectRatio' ) );
		}
		return section( 'Dimensions', fields );
	}

	function borderSection( supports ) {
		const b = supports.__experimentalBorder || supports.border;
		const fields = [];
		const border = [];

		if ( b ) {
			if ( b.color ) {
				border.push(
					presetControl( 'color', DATA.colors, {
						onPreset: ( attrs, slug ) => {
							attrs.borderColor = slug;
						},
						onCustom: ( attrs, val ) => setPath( attrs, 'style.border.color', val ),
					} )
				);
			}
			if ( b.width ) {
				border.push( pathField( 'width', input( 'text', 'e.g. 1px' ), 'style.border.width' ) );
			}
			if ( b.style ) {
				border.push( pathField( 'style', select( [ 'solid', 'dashed', 'dotted', 'none' ] ), 'style.border.style' ) );
			}
			if ( b.radius ) {
				border.push( pathField( 'radius', input( 'text', 'e.g. 12px' ), 'style.border.radius' ) );
			}
			fields.push( fieldRow( 'Border', border ) );
		}

		if ( supports.shadow ) {
			fields.push(
				presetControl( 'Shadow', DATA.shadows, {
					onPreset: ( attrs, slug ) => setPath( attrs, 'style.shadow', 'var:preset|shadow|' + slug ),
					onCustom: ( attrs, val ) => setPath( attrs, 'style.shadow', val ),
				} )
			);
		}

		return section( 'Border & shadow', fields );
	}

	function positionSection( supports ) {
		if ( ! supports.position || ! supports.position.sticky ) {
			return null;
		}
		const check = el( 'input', { type: 'checkbox', onChange: update } );
		const top = input( 'text', '0px' );
		collectors.push( ( attrs ) => {
			if ( check.checked ) {
				setPath( attrs, 'style.position', { type: 'sticky', top: top.value.trim() || '0px' } );
			}
		} );
		return section( 'Position', fieldRow( 'Sticky', field( 'enable', check ), field( 'top offset', top ) ) );
	}

	function backgroundSection( supports ) {
		const bg = supports.background;
		if ( ! bg || ! bg.backgroundImage ) {
			return null;
		}
		const url = input( 'url', 'https://…/image.jpg' );
		const id = input( 'number', 'Attachment ID (optional)' );
		const size = select( [ 'cover', 'contain', 'auto' ] );
		const position = input( 'text', 'e.g. 50% 50%' );
		const repeat = select( [ 'no-repeat', 'repeat' ] );

		collectors.push( ( attrs ) => {
			if ( ! url.value.trim() ) {
				return;
			}
			const image = { url: url.value.trim() };
			if ( id.value.trim() ) {
				image.id = Number( id.value.trim() );
			}
			setPath( attrs, 'style.background.backgroundImage', image );
			if ( size.value ) {
				setPath( attrs, 'style.background.backgroundSize', size.value );
			}
			if ( position.value.trim() ) {
				setPath( attrs, 'style.background.backgroundPosition', position.value.trim() );
			}
			if ( repeat.value ) {
				setPath( attrs, 'style.background.backgroundRepeat', repeat.value );
			}
		} );

		return section(
			'Background image',
			fieldRow( 'Image', field( 'URL', url ), field( 'attachment ID', id ) ),
			bg.backgroundSize ? fieldRow( 'Display', field( 'size', size ), field( 'position', position ), field( 'repeat', repeat ) ) : null
		);
	}

	function advancedSection( supports ) {
		if ( ! supports.anchor ) {
			return null;
		}
		const anchor = input( 'text', 'e.g. pricing' );
		collectors.push( ( attrs ) => {
			if ( anchor.value.trim() ) {
				attrs.anchor = anchor.value.trim();
			}
		} );
		return section( 'Advanced', field( 'HTML anchor (id)', anchor ) );
	}

	function customSection() {
		const area = textarea( 6, '{ "style": { "layout": { "selfStretch": "fill" } } }', true );
		collectors.push( ( attrs, errors ) => {
			const raw = area.value.trim();
			if ( ! raw ) {
				return;
			}
			try {
				deepMerge( attrs, JSON.parse( raw ) );
			} catch ( e ) {
				errors.push( 'Custom JSON: ' + e.message );
			}
		} );
		return section(
			'Custom attributes (JSON)',
			field( 'Merged in last, overrides the fields above', area, 'Anything the form does not cover. Keys this block does not support are removed and listed below the output.' )
		);
	}

	/* ---------------------------------------------------------------- render */

	function renderForm( name ) {
		collectors = [];
		currentBlock = name || null;
		formEl.innerHTML = '';
		document.querySelectorAll( 'datalist[id^="nsbm-dl-"]' ).forEach( ( n ) => n.remove() );

		if ( ! currentBlock ) {
			update();
			return;
		}

		const type = blocks.getBlockType( name );
		const s = type.supports || {};

		formEl.append(
			...[
				blockInfo( type ),
				styleSection( name, s ),
				attributesSection( type ),
				layoutSection( name, s ),
				alignSection( s ),
				colorSection( s ),
				typographySection( s ),
				spacingSection( s ),
				dimensionsSection( s ),
				borderSection( s ),
				positionSection( s ),
				backgroundSection( s ),
				advancedSection( s ),
				customSection(),
			].filter( Boolean )
		);

		update();
	}

	function update() {
		if ( ! out.markup ) {
			return;
		}

		out.errors.innerHTML = '';

		if ( ! currentBlock ) {
			out.markup.value = '';
			out.opening.value = '';
			out.json.value = '';
			return;
		}

		const attrs = {};
		const errors = [];
		collectors.forEach( ( fn ) => fn( attrs, errors ) );

		const known = blocks.getBlockType( currentBlock ).attributes || {};
		const dropped = Object.keys( attrs ).filter( ( key ) => ! known[ key ] );
		if ( dropped.length ) {
			errors.push( 'Not supported by this block, removed: ' + dropped.join( ', ' ) );
		}

		let markup = '';
		try {
			markup = blocks.serialize( blocks.createBlock( currentBlock, attrs ) );
		} catch ( e ) {
			errors.push( 'Could not serialize: ' + e.message );
		}

		out.markup.value = markup;
		out.opening.value = ( markup.match( /^<!--[\s\S]*?-->/ ) || [ '' ] )[ 0 ];
		out.json.value = JSON.stringify( attrs, null, '\t' );

		errors.forEach( ( msg ) => out.errors.append( el( 'p', { text: msg } ) ) );
	}

	function outputBox( label, key, rows ) {
		const area = el( 'textarea', { rows, readonly: true, className: 'large-text code' } );
		const button = el( 'button', { type: 'button', className: 'button', text: 'Copy' } );
		button.addEventListener( 'click', () => copy( area, button ) );
		out[ key ] = area;
		return el( 'div', { className: 'nsbm-out' }, el( 'div', { className: 'nsbm-out-head' }, el( 'strong', { text: label } ), button ), area );
	}

	function copy( area, button ) {
		const done = () => {
			button.textContent = 'Copied';
			setTimeout( () => {
				button.textContent = 'Copy';
			}, 1200 );
		};
		if ( navigator.clipboard && window.isSecureContext ) {
			navigator.clipboard.writeText( area.value ).then( done );
		} else {
			area.select();
			document.execCommand( 'copy' );
			done();
		}
	}

	function themeInfo() {
		const count = ( key ) => ( DATA[ key ] || [] ).length;
		return el(
			'p',
			{ className: 'nsbm-theme' },
			'Presets from ',
			el( 'strong', { text: DATA.theme || 'active theme' } ),
			`: ${ count( 'colors' ) } colors · ${ count( 'fontSizes' ) } font sizes · ${ count( 'fontFamilies' ) } font families · ${ count( 'spacing' ) } spacing sizes · ${ count( 'shadows' ) } shadows. Reload the page after editing theme.json.`
		);
	}

	function blockPicker() {
		const all = blocks.getBlockTypes().filter( ( b ) => b.name.startsWith( 'core/' ) && ! EXCLUDED_BLOCKS.includes( b.name ) );
		const categories = blocks.getCategories();
		const known = categories.map( ( c ) => c.slug );
		const groups = categories.concat( [ { slug: '__other', title: 'Other' } ] );

		const search = el( 'input', { type: 'search', placeholder: 'Filter blocks… (group, post, query)', className: 'regular-text' } );
		const sel = el( 'select', { className: 'nsbm-block-select' } );

		function fill() {
			const q = search.value.trim().toLowerCase();
			const previous = sel.value;
			sel.innerHTML = '';
			const placeholder = el( 'option', { text: '— Select a block —' } );
			placeholder.value = '';
			sel.append( placeholder );

			groups.forEach( ( cat ) => {
				const items = all
					.filter( ( b ) => ( cat.slug === '__other' ? ! known.includes( b.category ) : b.category === cat.slug ) )
					.filter( ( b ) => ! q || b.name.includes( q ) || ( b.title || '' ).toLowerCase().includes( q ) )
					.sort( ( a, b ) => ( a.title || a.name ).localeCompare( b.title || b.name ) );
				if ( ! items.length ) {
					return;
				}
				const group = el( 'optgroup', { label: cat.title } );
				items.forEach( ( b ) => {
					const o = el( 'option', { text: `${ b.title || b.name } — wp:${ b.name.replace( 'core/', '' ) }` } );
					o.value = b.name;
					group.append( o );
				} );
				sel.append( group );
			} );

			if ( previous && [ ...sel.options ].some( ( o ) => o.value === previous ) ) {
				sel.value = previous;
			}
		}

		search.addEventListener( 'input', fill );
		sel.addEventListener( 'change', () => renderForm( sel.value ) );
		fill();

		return el( 'div', { className: 'nsbm-picker' }, search, sel );
	}

	domReady( () => {
		const root = document.getElementById( 'nsbm-app' );
		if ( ! root ) {
			return;
		}

		if ( ! blocks.getBlockType( 'core/paragraph' ) ) {
			try {
				blockLibrary.registerCoreBlocks();
			} catch ( e ) {
				// eslint-disable-next-line no-console
				console.error( 'NSBM: registerCoreBlocks failed', e );
			}
		}

		formEl = el( 'div', { className: 'nsbm-form' } );
		out.errors = el( 'div', { className: 'nsbm-errors' } );

		const output = el(
			'div',
			{ className: 'nsbm-output' },
			outputBox( 'Opening comment', 'opening', 3 ),
			outputBox( 'Full block markup', 'markup', 8 ),
			outputBox( 'Attributes JSON', 'json', 8 ),
			out.errors
		);

		root.append( themeInfo(), blockPicker(), el( 'div', { className: 'nsbm-layout' }, formEl, output ) );
	} );
}() );
