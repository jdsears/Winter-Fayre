// What a pencil's form opens in, beside the page it is on, for the script
// to put on the page (../../../client/panel.js), with whatever it has to
// say. A browser draws nothing of it, and with no script it is not used.

import { html } from '../../html.js'
import { chevron, cross } from './icons.js'

export const panel = html`<template data-panel-parts>
<dialog class="panel" aria-label="Change this" data-panel data-saving="Saving..." data-waiting="One moment...">
  <div class="panel-top">
    <button class="desk-back" type="button" hidden data-panel-back>${chevron}<span>Back</span></button>
    <p class="panel-note" data-panel-note>The page changes as you type. Visitors see it once you save.</p>
    <button class="desk-out" type="button" data-panel-close>${cross}<span>Close</span></button>
  </div>
  <p class="form-said panel-said" role="alert" tabindex="-1" hidden data-panel-lost>There was no answer from the site. Nothing you typed is lost: check your connection, then press the button again.</p>
  <p class="form-said panel-said" role="alert" tabindex="-1" hidden data-panel-failed>The site could not do that just now. Nothing you typed is lost: please try again in a minute.</p>
  <div class="panel-in" data-panel-in></div>
  <div class="panel-asks" role="group" aria-label="Not saved yet" hidden data-panel-asks>
    <p><strong>You have not saved this.</strong> If you leave it now, what you typed is lost.</p>
    <p class="buttons"><button class="btn btn-purple" type="button" data-panel-stay>Go back to it</button> <button class="btn btn-outline" type="button" data-panel-leave>Leave it</button></p>
  </div>
</dialog>
<div class="bar-foot" role="region" aria-label="Not saved yet" hidden data-peek>
  <div class="bar-in">
    <p class="bar-words"><strong tabindex="-1">Not saved yet.</strong> This is how it will look.</p>
    <p class="bar-does"><button class="btn btn-gold" type="button" data-peek-save>Save it</button> <button class="btn btn-line" type="button" data-peek-back>Change it</button></p>
  </div>
</div>
</template>`
