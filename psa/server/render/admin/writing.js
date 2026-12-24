// What the box that a story is written in has round it, for the script to
// put there (../../../client/writing.js): a button for a heading, a link
// and a photograph, and what the last two open. A browser draws nothing of
// it. With no script the box is a plain one, and what to type for each is
// said over it (boxes.js).

import { html } from '../../html.js'
import { chain, cross, heading, photo } from './icons.js'

const top = (title) => html`<div class="picker-top">
    <h2 class="form-title" tabindex="-1" autofocus>${title}</h2>
    <button class="desk-out" type="button" data-picker-close>${cross}<span>Close</span></button>
  </div>`

// For a form that has such a box in it.
//   pages    those that a link may lead to
//   photos   whether there is anywhere to keep photographs
export const writingFor = ({ pages, photos }, fields) => fields.some(f => f.kind === 'paragraphs') && html`<template data-writing-parts>
<div class="writing" data-write>
  <div class="writing-bar" role="group">
    <button class="writing-button" type="button" aria-pressed="false" data-write-heading>${heading}<span>Heading</span></button>
    <button class="writing-button" type="button" aria-haspopup="dialog" data-write-link>${chain}<span>Link</span></button>
    ${photos && html`<button class="writing-button" type="button" aria-haspopup="dialog" data-write-photo>${photo}<span>Photograph</span></button>`}
  </div>
  <div class="writing-in" contenteditable="true" role="textbox" aria-multiline="true" data-write-in></div>
  <p class="writing-said" role="status" data-write-said data-apart="A link is a few words in one paragraph. Choose those, and press Link again." data-long="That is a lot of words for a link. Choose fewer, and press Link again." data-picture="To put in a photograph, press Photograph."></p>
</div>
<figure class="writing-photo" contenteditable="false" data-photo>
  <img alt="" hidden>
  <figcaption class="writing-photo-foot"><span data-photo-says data-gone="has been deleted, so visitors see nothing here."></span> <button class="btn btn-outline btn-small" type="button" data-photo-off>Take it out</button></figcaption>
</figure>
<dialog class="picker" aria-label="A link" data-picker="link">
  <form class="form">
    ${top('A link')}
    <label class="field"><span>The words to press</span><input name="words" maxlength="200" required></label>
    <label class="field"><span>Where they lead</span><select name="page"><option value="">Another website</option>${pages.map(p => html`<option value="${p.path}">${p.label}</option>`)}<option value="/give">Donate, on JustGiving</option></select></label>
    <label class="field" data-address><span>Its address</span><input name="address" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="www.example.org"></label>
    <p class="field-wrong" role="alert" hidden data-wrong></p>
    <p class="buttons"><button class="btn btn-purple" type="submit">Put it in</button> <button class="btn btn-outline" type="button" hidden data-off>Take the link off</button></p>
  </form>
</dialog>
<dialog class="picker picker-wide" aria-label="A photograph" data-picker="photo">
  ${top('A photograph')}
  <p class="form-said" role="alert" tabindex="-1" hidden data-lost>There was no answer from the site. Check your connection, then try again.</p>
  <p class="form-said" role="alert" tabindex="-1" hidden data-out>You are not signed in any more. What you have written is not lost: close this, press Save, and you will be asked to sign in again.</p>
  <p class="buttons" data-new><button class="btn btn-purple" type="button">Add a new one</button></p>
  <div class="picker-in" data-shelf></div>
  <p class="picker-next" hidden data-next>Press the photograph to put it in as it is. To change its words, find it in Photographs.</p>
</dialog>
</template>`
