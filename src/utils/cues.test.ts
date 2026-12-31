import { afterEach, describe, expect, it, vi } from 'vitest'
import { sanitizeCueHtml, stripCueMarkup } from './cues'

afterEach( () => {
	vi.unstubAllGlobals()
} )

describe( 'sanitizeCueHtml', () => {
	it( 'keeps the allowed tags without attributes and drops everything else', () => {
		expect( sanitizeCueHtml( '<b class="x" onclick="alert(1)">Bold</b> <img src=x onerror="alert(1)"><script>alert(1)</script><span>kept text</span>' ) )
			.toBe( '<b>Bold</b> alert(1)kept text' )
	} )

	it( 'escapes text so it renders literally', () => {
		expect( sanitizeCueHtml( 'a &lt;b&gt; &amp; c' ) ).toBe( 'a &lt;b&gt; &amp; c' )
	} )

	it( 'removes every tag without DOMParser', () => {
		vi.stubGlobal( 'DOMParser', undefined )
		expect( sanitizeCueHtml( '<b>Bold</b><i>it</i>' ) ).toBe( 'Boldit' )
	} )
} )

describe( 'stripCueMarkup', () => {
	it( 'removes every tag and decodes entities', () => {
		expect( stripCueMarkup( '<v Bob><b>Hi</b> &amp; bye</v>' ) ).toBe( 'Hi & bye' )
	} )
} )
