/* ============================================================
   G04Musik — Start, Navigation, Bedienung
   ============================================================ */
(function(){
  'use strict';
  var G = window.G, u = G.u, S = G.store, V = G.views, P = G.player;

  u.$('#brandVer').textContent = 'v'+G.VERSION;

  /* ---------- Navigation ---------- */
  function go(view,keepScroll){
    if(!V.NAV.some(function(n){ return n.id===view; })) view='music';
    S.view=view; S.save('view');
    if(location.hash.slice(1)!==view) history.replaceState(null,'','#'+view);
    V.render(); updateDock();
    if(!keepScroll) window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',function(){
    var h=location.hash.slice(1);
    if(h.indexOf('share/')===0){ importShareLink(h.slice(6)); return; }
    if(h&&h!==S.view) go(h);
  });
  /* Share-Link importieren */
  function importShareLink(dataStr){
    try{
      var r=G.lists.fromShareUrl(dataStr);
      var msg=[]; if(r.lists) msg.push(r.lists+(r.lists===1?' Liste':' Listen')); if(r.favs) msg.push(r.favs+' Favoriten');
      var summary = msg.length ? msg.join(' und ') : 'Nichts Neues';
      if(r.missing) summary += ' · '+r.missing+' Songs fehlen';
      u.confirm('Importieren?', summary, 'Ja', function(){
        u.toast('✓ Importiert');
        V.ui.listOpen=null; V.ui.musicTab='lists'; go('music');
      }, function(){
        go('music');
      });
    }catch(err){ u.toast(err.message||'Ungültiger Share-Link',true); go('music'); }
  }

  /* ---------- Mini-Player: sichtbar, wenn die Bühne nicht zu sehen ist ---------- */
  var heroVisible=true;
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){ heroVisible=es[0].isIntersecting; updateDock(); },{threshold:.12}).observe(u.$('#hero'));
  }
  function updateDock(){ V.dockWanted = u.$('#hero').hidden || !heroVisible; V.renderDock(); }

  /* ---------- Reaktion auf Änderungen ---------- */
  var lastKey=null, lastPlaying=null;
  S.on(function(what){
    if(what==='player'){
      V.renderStage(); V.renderNP(); V.renderDock(); V.updateLand();
      document.body.classList.toggle('np-paused',!P.playing);
      var k=P.cur?S.key(P.cur):null;
      if(k!==lastKey){ lastKey=k; V.markPlaying(); }
      else if(P.playing!==lastPlaying){ u.$$('.eq').forEach(function(e){ e.classList.toggle('is-paused',!P.playing); }); }
      lastPlaying=P.playing;
    }
    else if(what==='favs'){ V.refresh(); V.renderNP(); V.renderDock(); }
    else if(what==='lists'){ V.refresh(); }
    else if(what==='vol'){ V.syncVol(); }
    else if(what==='meta'){ V.renderStage(); V.renderNP(); V.renderDock(); if(P.refreshSession) P.refreshSession(); }
    else if(what==='import'){ V.importTick(); }
    else if(what==='library'||what==='yt'){ V.refresh(); if(what==='library') V.renderNP(); }
    else if(what==='settings'){ V.renderNP(); V.renderDock(); if(S.view==='settings') V.refresh(); }
  });
  setInterval(V.tick,500);

  /* ---------- Klicks ---------- */
  /* Stern auf einer Kachel: Favorit an/aus, ohne abzuspielen */
  function favFromTile(fb){
    var tile=fb.closest('[data-l][data-i]'); if(!tile) return;
    var r=V.lookup(tile.dataset.l,tile.dataset.i); if(!r||!r.item) return;
    var on=S.toggleFav(r.item);
    u.toast(on?'„'+r.item.title+'“ zu Favoriten hinzugefügt':'Aus Favoriten entfernt');
    var nb=document.querySelector('[data-l="'+tile.dataset.l+'"][data-i="'+tile.dataset.i+'"] [data-favbtn]'); if(nb) nb.classList.add('pop');
  }
  /* „⋯“ auf einer Kachel oder Zeile: dasselbe Menü wie langes Drücken */
  function moreFromTile(mb){
    var host=mb.closest('[data-l][data-i]'); if(host) itemMenu(host);
  }
  document.addEventListener('click',function(e){
    var fb=e.target.closest('[data-favbtn]');
    if(fb){ e.preventDefault(); e.stopPropagation(); favFromTile(fb); return; }
    var mb=e.target.closest('[data-morebtn]');
    if(mb){ e.preventDefault(); e.stopPropagation(); moreFromTile(mb); }
  },true);
  document.addEventListener('keydown',function(e){
    if(e.key!=='Enter'&&e.key!==' ') return;
    var fb=e.target.closest&&e.target.closest('[data-favbtn]');
    if(fb){ e.preventDefault(); e.stopPropagation(); favFromTile(fb); return; }
    var mb=e.target.closest&&e.target.closest('[data-morebtn]');
    if(mb){ e.preventDefault(); e.stopPropagation(); moreFromTile(mb); }
  },true);

  document.addEventListener('click',function(e){
    var el=e.target.closest('[data-library],[data-go],[data-rtab],[data-ytab],[data-l],[data-act],[data-mtab],[data-album],[data-cc],[data-rtag],[data-sw],[data-layout],[data-plopen],[data-setlang],[data-settheme],[data-miniidle]');
    if(!el) return;
    var d=el.dataset;
    if(d.library){ V.ui.musicTab=d.library; V.ui.album=null; V.ui.listOpen=null; V.ui.musicQuery=''; u.ls.set('musicTab',d.library); go('music'); return; }
    if(d.go){ e.preventDefault(); go(d.go); return; }
    if(d.rtab){ V.ui.radioTab=d.rtab; u.ls.set('radioTab',d.rtab); V.refresh(); return; }
    if(d.ytab){ V.ui.ytTab=d.ytab; u.ls.set('ytTab',d.ytab); V.refresh(); return; }
    if(d.l!=null&&d.i!=null){
      var r=V.lookup(d.l,d.i);
      if(r&&r.item){
        P.play(r.item,r.list);
        /* Einmaliger Hinweis auf das Menü */
        if(!u.ls.get('tipMenu',false)){ u.ls.set('tipMenu',true); setTimeout(function(){ u.toast('Tipp: Halte einen Titel gedrückt oder tippe auf ⋯ für mehr Möglichkeiten.'); },1500); }
      }
      return;
    }
    if(d.mtab){ V.ui.musicQuery=''; V.ui.musicTab=d.mtab; V.ui.album=null; V.ui.listOpen=null; u.ls.set('musicTab',d.mtab); V.refresh(); return; }
    if(d.album!=null){ V.ui.album=d.album; V.render(); window.scrollTo(0,u.$('#viewHost').offsetTop-80); return; }
    if(d.cc!=null){ S.radioCountry=d.cc; S.save('radioCountry'); V.ui.radioItems=null; V.refresh(); return; }
    if(d.rtag!=null){ V.ui.radioTag=d.rtag; V.ui.radioItems=null; V.refresh(); return; }
    if(d.setlang){ G.setLang(d.setlang); V.refresh(); V.renderNP(); V.renderStage(); V.renderDock(); return; }
    if(d.settheme){ setTheme(d.settheme); return; }
    if(d.miniidle){ S.set('miniIdle',+d.miniidle); V.refresh(); return; }
    if(d.plopen){ V.ui.listOpen=d.plopen; V.ui.musicTab='lists'; V.refresh(); var vh=u.$('#viewHost'); window.scrollTo(0,Math.max(0,vh.offsetTop-80)); return; }
    if(d.layout){ if(S.settings.layout!==d.layout){ S.set('layout',d.layout); V.refresh(); } return; }
    if(d.sw){ S.set(d.sw,!S.settings[d.sw]); if(d.sw==='viz'&&S.settings.viz&&!P.IOS) u.toast('Die echten Klangbalken starten mit dem nächsten Song.'); return; }
    if(d.act) act(d.act,el);
  });

  function act(a,el){
    switch(a){
      case 'pickFiles': u.$('#pickFiles').click(); break;
      case 'welcomeRadio': u.ls.set('welcomeDone',true); go('radio'); break;
      case 'welcomeYT': u.ls.set('welcomeDone',true); go('yt'); break;
      case 'welcomeHide': u.ls.set('welcomeDone',true); V.refresh(); break;
      case 'pickFolder': u.$('#pickFolder').click(); break;
      case 'toggle': P.toggle(); break;
      case 'mute': P.toggleMute(); u.toast(P.muted?'Ton aus':'Ton an'); break;
      case 'next': P.next(); break;
      case 'prev': P.prev(); break;
      case 'stop': P.stop(); break;
      case 'shuffle': S.set('shuffle',!S.settings.shuffle); u.toast(S.settings.shuffle?'Zufall an':'Zufall aus'); break;
      case 'repeat': var nx={off:'all',all:'one',one:'off'}[S.settings.repeat]; S.set('repeat',nx); u.toast({off:'Wiederholen aus',all:'Alle wiederholen',one:'Diesen Titel wiederholen'}[nx]); break;
      case 'fav': if(P.cur) u.toast(S.toggleFav(P.cur)?'Zu Favoriten hinzugefügt':'Aus Favoriten entfernt'); break;
      case 'sleep': sleepSheet(); break;
      case 'toStage': if(!P.cur) break; V.ui.playerOpen=true; go(P.cur.kind==='radio'?'radio':P.cur.kind==='yt'?'yt':'music',true); V.renderStage(); V.renderNP(); u.$('#hero').scrollIntoView({behavior:'smooth',block:'start'}); break;
      case 'closePlayer': V.ui.playerOpen=false; V.ui.playerDismissed=P.cur?S.key(P.cur):null; V.syncPlayerLayout(); V.updateLand(); break;
      case 'queue': showQueue(); break;
      case 'playOrder': var so=G.library.songs(); if(so.length){ S.set('shuffle',false); P.play(so[0],so); } break;
      case 'playAll': var s=G.library.songs(); if(s.length){ S.set('shuffle',true); P.play(s[Math.floor(Math.random()*s.length)],s); } break;
      case 'albumBack': V.ui.album=null; V.ui.musicTab='albums'; V.refresh(); break;
      case 'radioRetry': V.ui.radioKey=''; V.ui.radioItems=null; V.refresh(); break;
      case 'clearLib': u.confirm('Bibliothek leeren?','Alle eigenen Songs und Musikvideos werden von diesem Gerät entfernt. Die Originaldateien bleiben, wo sie waren.','Leeren',function(){ if(P.cur&&P.cur.kind==='track') P.stop(); G.library.clear().then(function(){ u.toast('Bibliothek geleert'); }); }); break;
      case 'resetAll': u.confirm('Alles zurücksetzen?','Favoriten, Verlauf, YouTube-Liste und Einstellungen werden gelöscht. Deine Bibliothek bleibt.','Zurücksetzen',function(){ S.resetAll(); location.reload(); }); break;
      case 'install': install(); break;
      case 'idlePlay': (function(){
          var list;
          if(S.view==='music'){ list=G.library.songs(); S.set('shuffle',false); }
          else if(S.view==='radio'){ list=G.store.favs.filter(function(f){return f.kind==='radio';}); if(!list.length) list=V.ui.radioItems||[]; }
          else { list=G.store.favs.filter(function(f){return f.kind==='yt';}); if(!list.length) list=G.store.yt.length?G.store.yt:(V.ui.ytResults||[]); }
          if(list&&list.length) P.play(list[0],list);
        })(); break;
      case 'favExport': exportSheet('fav:'+((el&&el.dataset.kind)||'track')); break;
      case 'landMin': V.ui.landMin=true; V.updateLand(); V.renderNP(); break;
      case 'landFull': V.ui.landMin=false; V.updateLand(); V.renderNP(); break;
      case 'npMore': npMore(); break;
      case 'npInfo': if(P.cur&&P.cur.kind==='radio') u.sheet('Songinfos','<div class="np__info">'+V.radioInfo(P.cur)+'</div>'); break;
      case 'npProxy': proxySheet(); break;
      case 'pip': G.pip.toggle(); break;
      case 'lang': G.setLang(G.lang==='en'?'de':'en'); V.refresh(); V.renderNP(); V.renderStage(); V.renderDock(); u.toast(G.lang==='en'?'English':'Deutsch'); break;
      case 'theme': setTheme(document.documentElement.getAttribute('data-theme')==='light'?'dark':'light'); break;
      case 'copyright': u.sheet('Copyright',
          '<p><b>G04Musik</b> · Version '+G.VERSION+'</p>'+
          '<p>© '+Math.max(2026,new Date().getFullYear())+' <b>PaulFV</b>. Alle Rechte vorbehalten.</p>'+
          '<p>App, Name, Icon und Gestaltung sind urheberrechtlich geschützt. Weitergabe, Veränderung oder Veröffentlichung nur mit Erlaubnis von PaulFV.</p>'+
          '<p style="color:var(--tx-2);font-size:13px">Eigene Songs und Musikvideos gehören ihren Urhebern. Radiosender über radio-browser.info, Videos über YouTube – es gelten deren Bedingungen.</p>'); break;
      case 'toList': if(P.cur) listPicker(P.cur); break;
      case 'plNew': nameSheet('Neue Liste','',function(n){ var l=G.lists.create(n); u.toast('Liste „'+l.name+'“ angelegt'); V.ui.listOpen=l.id; V.ui.musicTab='lists'; if(S.view!=='music') go('music'); else V.refresh(); }); break;
      case 'plImport': u.$('#pickList').click(); break;
      case 'plExportAll': G.lists.exportFile('all','json').then(function(ok){ if(ok) u.toast('Favoriten und alle Listen exportiert'); }); break;
      case 'plBack': V.ui.listOpen=null; V.refresh(); break;
      case 'plPlay': case 'plShuffle':
        var r=V.lookup('pl',0); if(r&&r.list.length){ S.set('shuffle',a==='plShuffle'); P.play(a==='plShuffle'? r.list[Math.floor(Math.random()*r.list.length)] : r.list[0], r.list); } break;
      case 'plExport': exportSheet(V.ui.listOpen); break;
      case 'plShare': shareList(V.ui.listOpen); break;
      case 'plShareLink': shareLink(V.ui.listOpen); break;
      case 'plRename': var lr=G.lists.get(V.ui.listOpen); if(lr) nameSheet('Liste umbenennen',lr.name,function(n){ G.lists.rename(lr.id,n); u.toast('Umbenannt'); }); break;
      case 'plDelete': var ld=G.lists.get(V.ui.listOpen); if(ld) u.confirm('Liste löschen?','„'+ld.name+'“ wird gelöscht. Die Songs selbst bleiben in deiner Bibliothek.','Löschen',function(){ G.lists.remove(ld.id); V.ui.listOpen=null; u.toast('Liste gelöscht'); }); break;
      case 'ytClear': V.ui.ytQuery=''; V.ui.ytResults=null; V.ui.ytErr=''; V.ui.ytBusy=false; V.refresh(); break;
      case 'ytKey': ytKeySheet(); break;
      case 'dsServer': dsSheet(); break;
    }
  }

  /* ---------- Listen: Namen eingeben, Liste wählen, exportieren ---------- */
  function nameSheet(title,val,cb){
    u.sheet(title,'<form id="nameForm" style="display:flex;flex-direction:column;gap:10px"><label class="field">'+u.ic('edit',18)+'<input id="nameIn" type="text" maxlength="60" placeholder="Name der Liste" value="'+u.esc(val)+'" autocomplete="off"></label>'+
      '<div class="btn-row" style="justify-content:flex-end"><button class="btn btn--solid" type="submit">Speichern</button></div></form>',function(b){
      u.$('#nameForm',b).addEventListener('submit',function(e){ e.preventDefault(); var n=u.$('#nameIn').value.trim(); if(!n){ u.$('#nameIn').focus(); return; } u.closeSheet(); cb(n); });
    });
  }
  function listPicker(it){
    var L=G.lists.all;
    u.sheet('Zu Liste hinzufügen',
      '<p>„'+u.esc(it.title)+'“</p><div class="pick-list">'+
      L.map(function(l){ var has=l.items.some(function(x){ return S.key(x)===S.key(it); });
        return '<button class="act" type="button" data-pl="'+u.esc(l.id)+'"'+(has?' disabled style="opacity:.5"':'')+'>'+u.ic('lists',18)+'<span>'+u.esc(l.name)+'<small>'+l.items.length+(l.items.length===1?' Eintrag':' Einträge')+(has?' · schon drin':'')+'</small></span></button>'; }).join('')+
      '</div><form id="plNewForm" class="filterbar"><label class="field field--sm">'+u.ic('plus',17)+'<input id="plNewIn" type="text" maxlength="60" placeholder="Neue Liste anlegen" autocomplete="off"></label><button class="btn btn--solid btn--icon" type="submit" aria-label="Anlegen und hinzufügen">'+u.ic('plus',18)+'</button></form>',
      function(b){
        b.addEventListener('click',function(e){ var x=e.target.closest('[data-pl]'); if(!x||x.disabled) return; u.closeSheet(); if(G.lists.add(x.dataset.pl,it)) u.toast('Zu „'+G.lists.get(x.dataset.pl).name+'“ hinzugefügt'); });
        u.$('#plNewForm',b).addEventListener('submit',function(e){ e.preventDefault(); var n=u.$('#plNewIn').value.trim(); if(!n){ u.$('#plNewIn').focus(); return; } var l=G.lists.create(n,[it]); u.closeSheet(); u.toast('Liste „'+l.name+'“ angelegt'); });
      });
  }
  function exportSheet(id){
    var PL=G.lists, l = String(id).indexOf('fav:')===0 ? PL.favList(id.slice(4)) : id===PL.FAV_ID ? PL.favList() : PL.get(id); if(!l) return;
    var opt=function(k,icon,name,desc){ return '<button class=”act” type=”button” data-ex=”'+k+'”>'+u.ic(icon,18)+'<span>'+name+'<small>'+desc+'</small></span></button>'; };
    u.sheet('„'+l.name+'” exportieren',
      opt('json','upload','G04Musik-Datei (.json)','Zum Sichern oder für ein anderes Gerät mit G04Musik – alles bleibt erhalten')+
      opt('m3u8','lists','M3U8','Für die meisten Player (VLC, Winamp, Handy-Apps), Umlaute sicher')+
      opt('m3u','lists','M3U','Ältere Variante von M3U8 für sehr alte Player')+
      opt('xspf','lists','XSPF','Für VLC & Co. – mit Titel, Künstler, Album und Länge')+
      opt('pls','radio','PLS','Älteres Format, gut für Radiosender und Internetradio-Programme')+
      opt('csv','rows','CSV-Tabelle','Zum Öffnen in Excel oder Google Tabellen')+
      opt('txt','file','Textliste (.txt)','„Künstler – Titel” zum Verschicken oder Ausdrucken')+
      '<p style=”font-size:12.5px;color:var(--tx-2)”>Sender und YouTube werden mit Adresse gespeichert, eigene Songs mit dem Dateinamen – die Musikdateien selbst sind nicht enthalten.</p>',
      function(b){ b.addEventListener('click',function(e){ var x=e.target.closest('[data-ex]'); if(!x) return; u.closeSheet(); PL.exportFile(id,x.dataset.ex).then(function(ok){ if(ok) u.toast('Als '+x.dataset.ex.toUpperCase()+' exportiert'); }); }); });
  }
  /* Teilen: Liste als G04Musik-JSON exportieren und sofort teilen (WhatsApp, Email, etc.) */
  function shareList(id){
    var PL=G.lists, l = String(id).indexOf('fav:')===0 ? PL.favList(id.slice(4)) : id===PL.FAV_ID ? PL.favList() : PL.get(id); if(!l) return;
    PL.exportFile(id, 'json').then(function(ok){ if(!ok) u.toast('Fehler beim Erstellen der Datei',true); });
  }
  /* Song teilen: Als temporäre Liste exportieren und sofort teilen */
  function shareSong(it){
    var PL=G.lists;
    var tempList = { name: it.title, items: [it.kind==='track' ? { kind: 'track', id: it.id, title: it.title, fileName: it.fileName||'', size: it.size||0, artist: it.artist||'', album: it.album||'', duration: it.duration||0, isVideo: !!it.isVideo } : it.kind==='radio' ? { kind: 'radio', id: it.id, title: it.title, url: it.url, hls: !!it.hls, art: it.art||'' } : { kind: 'yt', id: it.id, title: it.title, ytType: it.ytType, ytId: it.ytId, art: it.art||'', duration: it.duration||0 }] };
    var json = PL.toJSON([tempList]);
    var blob = new Blob([json], {type: 'application/json'});
    var file = new File([blob], it.title+'.g04musik.json', {type: 'application/json'});
    if(navigator.canShare && navigator.canShare({files:[file]}) && /iP(hone|ad|od)|Android/.test(navigator.userAgent)){
      navigator.share({files:[file], title: 'Song: '+it.title}).catch(function(e){ if(e&&e.name!=='AbortError') u.toast('Fehler beim Teilen',true); });
    } else {
      var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=file.name;
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500);
    }
  }
  /* Share-Link mit QR-Code */
  function shareLink(id){
    var PL=G.lists, l = String(id).indexOf('fav:')===0 ? PL.favList(id.slice(4)) : id===PL.FAV_ID ? PL.favList() : PL.get(id); if(!l) return;
    var url = PL.toShareUrl(l);
    var body = '<div style="text-align:center;padding:20px"><div id="qrCode" style="display:inline-block;margin-bottom:20px"></div><p>Link zum Teilen:</p><input type="text" readonly value="'+u.esc(location.origin+location.pathname+'#share/'+url.slice(5))+'" style="width:100%;padding:8px;font-size:12px;margin-bottom:10px" id="shareLink"><button type="button" data-copy-link class="btn btn--sm" style="width:100%">Link kopieren</button></div>';
    u.sheet('„'+l.name+'" teilen · Link & QR-Code',body,function(b){
      new QRCode(u.$('#qrCode',b),{ text: location.origin+location.pathname+'#share/'+url.slice(5), width: 200, height: 200, colorDark: 'var(--txt)', colorLight: 'var(--bg)' });
      u.$('[data-copy-link]',b).addEventListener('click',function(){ var el=u.$('#shareLink',b); el.select(); document.execCommand('copy'); u.toast('Link kopiert'); });
    });
  }
  /* Position eines angezeigten Eintrags in der gespeicherten Liste */
  function rawIndex(l,it){
    for(var i=0;i<l.items.length;i++){ var x=l.items[i];
      if(S.key(x)===S.key(it) || (x.kind==='track'&&it.kind==='track'&&x.fileName&&x.fileName===it.fileName)) return i; }
    return -1;
  }
  /* Zusatzknöpfe des Players als Blatt (Handy) */
  function npMore(){
    var c=P.cur; if(!c) return;
    var fav=S.isFav(c), rep={off:'aus',all:'alle',one:'ein Titel'}[S.settings.repeat];
    var volBlock='<div class="vol-card"><button class="icon-btn" type="button" data-act="mute" data-volicon="20"></button>'+
      (P.IOS?'<span class="vol-card__note">Lautstärke: mit den Tasten am Gerät</span>'
        :'<input id="volRange2" type="range" min="0" max="100" step="1" value="'+Math.round(S.settings.volume*100)+'" aria-label="Lautstärke"><span class="num" id="volPct"></span>')+'</div>';
    u.sheet(V.shown(c).title,
      volBlock+
      '<button class="act" type="button" data-m="queue">'+u.ic('queue',18)+'Warteschlange</button>'+
      '<button class="act" type="button" data-m="prev">'+u.ic('prev',18)+'Zurück</button>'+
      '<button class="act" type="button" data-m="shuffle">'+u.ic('shuffle',18)+'Zufall</button>'+
      (G.pip&&G.pip.supported()?'<button class="act" type="button" data-m="pip">'+u.ic('pip',18)+'Bild-in-Bild</button>':'')+
      (c.kind==='radio'?'<button class="act" type="button" data-m="info">'+u.ic('info',18)+'Songinfos</button>':'')+
      '<button class="act" type="button" data-m="fav">'+u.ic(fav?'starF':'star',18)+(fav?'Aus Favoriten entfernen':'Zu Favoriten')+'</button>'+
      '<button class="act" type="button" data-m="list">'+u.ic('listAdd',18)+'Zu Liste hinzufügen</button>'+
      '<button class="act" type="button" data-m="repeat">'+u.ic(S.settings.repeat==='one'?'repeat1':'repeat',18)+'<span>Wiederholen<small>jetzt: '+rep+'</small></span></button>'+
      '<button class="act" type="button" data-m="sleep">'+u.ic('moon',18)+'<span>Einschlaf-Timer<small>'+(P.sleepAt?'noch '+P.sleepLeft()+' min':'aus')+'</small></span></button>'+
      '<button class="act act--danger" type="button" data-m="stop">'+u.ic('trash',18)+'Wiedergabe beenden</button>',
      function(b){ V.syncVol(); b.addEventListener('click',function(e){ var x=e.target.closest('[data-m]'); if(!x) return; var m=x.dataset.m; u.closeSheet();
        if(m==='queue') showQueue(); else if(m==='prev') P.prev(); else if(m==='shuffle') act('shuffle'); else if(m==='info') act('npInfo'); else if(m==='pip') G.pip.toggle(); else if(m==='fav') act('fav'); else if(m==='list') act('toList'); else if(m==='repeat') act('repeat'); else if(m==='sleep') act('sleep'); else act('stop'); }); });
  }
  function ytKeySheet(){
    var cur=u.ls.get('ytKey','');
    u.sheet('YouTube-Suchschlüssel',
      '<p>Optional. Mit einem eigenen, kostenlosen Schlüssel von Google sucht die App direkt bei YouTube. Ohne Schlüssel nutzt sie freie Ersatz-Server.</p>'+
      '<p style="font-size:13px;color:var(--tx-2)">So bekommst du ihn: console.cloud.google.com → Projekt anlegen → „YouTube Data API v3“ aktivieren → Anmeldedaten → API-Schlüssel erstellen. Der Schlüssel bleibt nur auf diesem Gerät.</p>'+
      '<label class="field">'+u.ic('link',18)+'<input id="ytKeyIn" type="text" autocomplete="off" spellcheck="false" placeholder="API-Schlüssel einfügen" value="'+u.esc(cur)+'"></label>'+
      '<div class="btn-row" style="justify-content:flex-end">'+(cur?'<button class="btn btn--danger" type="button" data-k="del">Entfernen</button>':'')+'<button class="btn btn--solid" type="button" data-k="save">Speichern</button></div>',
      function(b){ b.addEventListener('click',function(e){ var x=e.target.closest('[data-k]'); if(!x) return;
        if(x.dataset.k==='save'){ var v=u.$('#ytKeyIn').value.trim(); if(v) u.ls.set('ytKey',v); else u.ls.del('ytKey'); u.toast(v?'Schlüssel gespeichert':'Kein Schlüssel'); }
        else { u.ls.del('ytKey'); u.toast('Schlüssel entfernt'); }
        u.closeSheet(); V.refresh(); }); });
  }

  /* ---------- DS-Server (Synology): Audio Station oder DS File ---------- */
  var dsState={ mode:'audio', songs:null, q:'', sel:{}, path:'', items:null, busy:'' };
  function dsSheet(){
    var DS=G.ds, c=DS.cfg(); dsState.mode=c.mode||'audio';
    if(DS.connected(dsState.mode)) return dsState.mode==='audio'? dsSongsSheet() : dsFilesSheet();
    var help='<details class="fold ds-help"><summary><h3>So richtest du deine DiskStation ein</h3><span class="fold__chev">'+u.ic('down',16)+'</span></summary>'+
      '<ol class="ds-steps">'+
      '<li>Die DiskStation muss über <b>https</b> erreichbar sein, z. B. <code>https://name.synology.me:5001</code> (Systemsteuerung → Externer Zugriff → DDNS, Zertifikat von Let’s Encrypt).</li>'+
      '<li>Browser erlauben den Zugriff aus einer Web-App nur, wenn die DiskStation es freigibt. Dafür in DSM: <b>Systemsteuerung → Anmeldeportal → Erweitert → Reverse Proxy → Erstellen</b>.</li>'+
      '<li>Quelle: HTTPS, deine Adresse, ein freier Port (z. B. <code>5443</code>). Ziel: HTTP, <code>localhost</code>, Port <code>5000</code>.</li>'+
      '<li>Reiter <b>Benutzerdefinierte Kopfzeile → Erstellen</b>: Name <code>Access-Control-Allow-Origin</code>, Wert <code>'+u.esc(location.origin)+'</code>. Speichern.</li>'+
      '<li>Hier in der App dann die Adresse mit diesem Port eintragen, z. B. <code>https://name.synology.me:5443</code>.</li>'+
      '</ol>'+
      '<p class="ds-note">Ohne Einrichtung geht es auch so: Den Musik-Ordner der DiskStation als Netzlaufwerk verbinden (Windows: Explorer → „Netzlaufwerk verbinden“, Mac: Finder → „Mit Server verbinden“, iPhone/iPad: Dateien-App → „Mit Server verbinden“) und dann hier über <b>Dateien</b> oder <b>Ordner</b> hinzufügen.</p>'+
      '</details>';
    u.sheet('Vom DS-Server importieren',
      '<p>Musik von deiner Synology DiskStation in die App holen. Die Titel werden auf dieses Gerät geladen und laufen danach auch ohne Verbindung.</p>'+
      '<button class="act ds-pick" type="button" data-ds="picker">'+u.ic('file',18)+'<span>Über die DS file-App auswählen<small>Öffnet die Dateiauswahl deines Geräts. Dort DS file wählen, anmelden und Dateien antippen – ohne Einrichtung an der DiskStation.</small></span>'+u.ic('chev',16)+'</button>'+
      '<details class="fold ds-help"><summary><h3>DS file in der Dateiauswahl finden</h3><span class="fold__chev">'+u.ic('down',16)+'</span></summary>'+
      '<ol class="ds-steps">'+
      '<li><b>iPhone / iPad:</b> In der Dateiauswahl auf „Durchsuchen“ tippen. Steht DS file nicht unter „Orte“: oben rechts auf ⋯ → „Bearbeiten“ und DS file einschalten. Die App fragt dann nach Code oder Face ID.</li>'+
      '<li><b>Android:</b> In der Dateiauswahl links das Menü ☰ öffnen und DS file wählen. Taucht es dort nicht auf, unterstützt deine DS file-Version das nicht – dann unten direkt mit der DiskStation verbinden.</li>'+
      '<li><b>Computer:</b> Den Musik-Ordner der DiskStation als Netzlaufwerk verbinden und dann über <b>Dateien</b> oder <b>Ordner</b> hinzufügen.</li>'+
      '</ol></details>'+
      '<p class="ds-or">oder direkt mit der DiskStation verbinden</p>'+
      '<div class="seg2 ds-mode"><button type="button" class="seg2__b'+(dsState.mode==='audio'?' is-on':'')+'" data-dm="audio">'+u.ic('music',15)+'<span>Audio Station</span></button><button type="button" class="seg2__b'+(dsState.mode==='files'?' is-on':'')+'" data-dm="files">'+u.ic('folder',15)+'<span>DS File (Ordner)</span></button></div>'+
      '<form id="dsForm" style="display:flex;flex-direction:column;gap:10px" autocomplete="on">'+
      '<label class="field">'+u.ic('nas',18)+'<input id="dsUrl" type="url" inputmode="url" autocomplete="url" spellcheck="false" placeholder="https://name.synology.me:5001" value="'+u.esc(c.url||'')+'"></label>'+
      '<label class="field">'+u.ic('edit',18)+'<input id="dsUser" type="text" autocomplete="username" spellcheck="false" placeholder="Benutzername" value="'+u.esc(c.user||'')+'"></label>'+
      '<label class="field">'+u.ic('info',18)+'<input id="dsPass" type="password" autocomplete="current-password" placeholder="Passwort"></label>'+
      '<label class="field" id="dsOtpRow" hidden>'+u.ic('clock',18)+'<input id="dsOtp" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="Bestätigungscode (2-Faktor)"></label>'+
      '<p class="ds-err" id="dsErr" hidden></p>'+
      '<div class="btn-row" style="justify-content:flex-end"><button class="btn btn--solid" type="submit" id="dsGo">'+u.ic('nas',17)+'Verbinden</button></div>'+
      '</form>'+help+
      '<p class="ds-note">Das Passwort wird nicht gespeichert. Die App merkt sich nur Adresse und Benutzername.</p>',
      function(b){
        b.addEventListener('click',function(e){ var pk=e.target.closest('[data-ds="picker"]'); if(!pk) return; u.closeSheet(); u.$('#pickFiles').click(); });
        b.addEventListener('click',function(e){ var x=e.target.closest('[data-dm]'); if(!x) return;
          dsState.mode=x.dataset.dm; u.$$('[data-dm]',b).forEach(function(y){ y.classList.toggle('is-on',y===x); }); });
        u.$('#dsForm',b).addEventListener('submit',function(e){
          e.preventDefault();
          var url=u.$('#dsUrl').value, user=u.$('#dsUser').value.trim(), pass=u.$('#dsPass').value, otp=u.$('#dsOtp').value.trim();
          var er=u.$('#dsErr'), go=u.$('#dsGo');
          if(!url.trim()||!user||!pass){ er.hidden=false; er.textContent='Bitte Adresse, Benutzername und Passwort eingeben.'; return; }
          er.hidden=true; go.disabled=true; go.lastChild.textContent='Verbinde …';
          G.ds.connect(url,user,pass,otp,dsState.mode).then(function(){
            G.ds.saveCfg({url:G.ds.normUrl(url),user:user,mode:dsState.mode});
            dsState.songs=null; dsState.items=null; dsState.sel={}; dsState.q=''; dsState.path='';
            dsState.mode==='audio'? dsSongsSheet() : dsFilesSheet();
          }).catch(function(x){
            go.disabled=false; go.lastChild.textContent='Verbinden';
            if(x.code==='API403'||x.code==='API404'){ u.$('#dsOtpRow').hidden=false; u.$('#dsOtp').focus(); }
            er.hidden=false;
            er.innerHTML=u.esc(x.message)+(x.code==='NET'?'<br><small>Stimmt die Adresse? Wenn ja, fehlt meist die Freigabe für Web-Apps (siehe „So richtest du deine DiskStation ein“). Bei einem eigenen Zertifikat die Adresse einmal im Browser öffnen und bestätigen.</small>':'');
            if(x.code==='NET'){ var h=b.querySelector('.ds-help'); if(h) h.open=true; }
          });
        });
      });
  }
  function dsHead(){
    var c=G.ds.cfg();
    return '<div class="ds-bar"><span class="ds-bar__t">'+u.ic('nas',16)+'<span>'+u.esc((c.url||'').replace(/^https?:\/\//,''))+' · '+u.esc(c.user||'')+'</span></span>'+
      '<span class="btn-row"><button class="btn btn--sm" type="button" data-ds="switch">'+(dsState.mode==='audio'?u.ic('folder',15)+'DS File':u.ic('music',15)+'Audio Station')+'</button>'+
      '<button class="btn btn--sm" type="button" data-ds="logout">Trennen</button></span></div>';
  }
  function dsSelBar(n,size,label){
    return '<div class="btn-row ds-foot"><span class="ds-count num">'+n+' ausgewählt'+(size?' · '+u.bytes(size):'')+'</span>'+
      '<button class="btn btn--solid" type="button" data-ds="import"'+(n?'':' disabled')+'>'+u.ic('download',17)+(label||'Importieren')+'</button></div>';
  }
  function dsRow(key,t,s,on,extra){
    return '<button class="act ds-row'+(on?' is-on':'')+'" type="button" data-dk="'+u.esc(key)+'">'+u.ic(on?'check':'box',18)+'<span>'+u.esc(t)+'<small>'+s+'</small></span>'+(extra||'')+'</button>';
  }
  function dsBusy(msg){ u.sheet('Vom DS-Server importieren', dsHead()+'<div class="empty"><span class="empty__ic">'+u.ic('nas',26)+'</span><b>'+u.esc(msg)+'</b></div>', dsBind); }
  function dsBind(b){
    b.addEventListener('click',function(e){
      var x=e.target.closest('[data-ds]'); if(!x) return;
      if(x.dataset.ds==='logout'){ G.ds.logout(); dsState.songs=null; dsState.items=null; dsState.sel={}; u.closeSheet(); u.toast('Verbindung getrennt'); }
      if(x.dataset.ds==='switch'){ var c=G.ds.cfg(); c.mode=dsState.mode==='audio'?'files':'audio'; G.ds.saveCfg(c); dsState.sel={}; dsSheet(); }
    });
  }
  function dsFail(x){
    if(x.code==='API106'||x.code==='API119'){ G.ds.sid={}; u.toast('Sitzung abgelaufen – bitte neu verbinden.',true); dsSheet(); return; }
    u.toast(x.message||'Fehler bei der DiskStation.',true);
  }

  /* Audio Station: alle Titel, durchsuchen, auswählen */
  function dsSongsSheet(){
    if(!dsState.songs){
      dsBusy('Titel werden geladen …');
      G.ds.songs(function(n,tot){ var e=document.querySelector('.sheet__body .empty b'); if(e) e.textContent='Titel werden geladen … '+n+' von '+tot; })
        .then(function(list){ dsState.songs=list; dsSongsSheet(); }).catch(dsFail);
      return;
    }
    var L=dsState.songs, q=dsState.q.toLowerCase();
    var hit=L.filter(function(s){ return !q || (s.title+' '+s.artist+' '+s.album).toLowerCase().indexOf(q)>=0; });
    var MAX=250, shown=hit.slice(0,MAX);
    var selN=0, selSize=0; L.forEach(function(s){ if(dsState.sel[s.id]){ selN++; selSize+=s.size||0; } });
    var allOn=hit.length&&hit.every(function(s){ return dsState.sel[s.id]; });
    u.sheet('Audio Station',
      dsHead()+
      '<label class="field field--sm">'+u.ic('search',17)+'<input id="dsQ" type="search" placeholder="Titel, Künstler oder Album" value="'+u.esc(dsState.q)+'" autocomplete="off"></label>'+
      '<div class="btn-row" style="justify-content:space-between;align-items:center"><span class="ds-count">'+hit.length+' von '+L.length+' Titeln</span>'+
      (hit.length?'<button class="btn btn--sm" type="button" data-ds="all">'+(allOn?'Keine auswählen':'Alle '+hit.length+' auswählen')+'</button>':'')+'</div>'+
      '<div class="pick-list ds-list">'+(shown.length? shown.map(function(s){
        var have=G.library.has(s.name,s.size);
        return dsRow(s.id,s.title,u.esc([s.artist||'Unbekannt',s.album].filter(Boolean).join(' · '))+(s.duration?' · '+u.fmt(s.duration):'')+(have?' · schon in der App':''),!!dsState.sel[s.id]);
      }).join('') : '<p class="ds-note">Keine Titel gefunden.</p>')+
      (hit.length>MAX?'<p class="ds-note">'+(hit.length-MAX)+' weitere – Suche eingrenzen oder „Alle auswählen“.</p>':'')+'</div>'+
      dsSelBar(selN,selSize),
      function(b){
        dsBind(b);
        var qi=u.$('#dsQ',b), tmr=0;
        qi.addEventListener('input',function(){ clearTimeout(tmr); tmr=setTimeout(function(){ dsState.q=qi.value; dsSongsSheet(); var n=u.$('#dsQ'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); } },250); });
        b.addEventListener('click',function(e){
          var r=e.target.closest('[data-dk]'), a=e.target.closest('[data-ds]');
          if(r){ var id=r.dataset.dk; if(dsState.sel[id]) delete dsState.sel[id]; else dsState.sel[id]=1; var sc=b.scrollTop; dsSongsSheet(); var nb=u.$('#sheetBody'); if(nb) nb.scrollTop=sc; return; }
          if(!a) return;
          if(a.dataset.ds==='all'){ hit.forEach(function(s){ if(allOn) delete dsState.sel[s.id]; else dsState.sel[s.id]=1; }); dsSongsSheet(); }
          if(a.dataset.ds==='import'){ var pick=L.filter(function(s){ return dsState.sel[s.id]; }); dsState.sel={}; dsRun(pick, G.ds.getSong); }
        });
      });
  }

  /* DS File: Ordner durchblättern, Dateien oder ganze Ordner wählen */
  function dsFilesSheet(){
    if(!dsState.items){
      dsBusy('Ordner wird geöffnet …');
      (dsState.path? G.ds.list(dsState.path) : G.ds.shares()).then(function(items){ dsState.items=items; dsFilesSheet(); }).catch(function(x){
        if(dsState.path){ dsState.path=dsState.path.replace(/\/[^\/]*$/,''); dsState.items=null; }
        dsFail(x); });
      return;
    }
    var items=dsState.items, files=items.filter(function(x){ return !x.dir; }), dirs=items.filter(function(x){ return x.dir; });
    var selN=0, selSize=0; Object.keys(dsState.sel).forEach(function(k){ selN++; selSize+=dsState.sel[k].size||0; });
    var crumbs=dsState.path? dsState.path.split('/').filter(Boolean) : [];
    var path='<div class="ds-path"><button class="btn btn--sm" type="button" data-dp="">'+u.ic('nas',15)+'DiskStation</button>'+
      crumbs.map(function(c,i){ return u.ic('chev',14)+'<button class="btn btn--sm" type="button" data-dp="/'+u.esc(crumbs.slice(0,i+1).join('/'))+'">'+u.esc(c)+'</button>'; }).join('')+'</div>';
    var allOn=files.length&&files.every(function(f){ return dsState.sel[f.path]; });
    u.sheet('DS File',
      dsHead()+path+
      (dsState.path?'<div class="btn-row" style="justify-content:space-between;align-items:center">'+
        '<button class="btn btn--sm" type="button" data-ds="walk">'+u.ic('download',15)+'Ganzen Ordner importieren</button>'+
        (files.length?'<button class="btn btn--sm" type="button" data-ds="all">'+(allOn?'Keine':'Alle '+files.length)+'</button>':'')+'</div>':'')+
      '<div class="pick-list ds-list">'+
        dirs.map(function(d){ return '<button class="act" type="button" data-dp="'+u.esc(d.path)+'">'+u.ic('folder',18)+'<span>'+u.esc(d.name)+'</span>'+u.ic('chev',16)+'</button>'; }).join('')+
        files.map(function(f){ return dsRow(f.path,f.name,u.bytes(f.size)+(G.library.has(f.name,f.size)?' · schon in der App':''),!!dsState.sel[f.path]); }).join('')+
        (!items.length?'<p class="ds-note">Hier liegen keine Musik- oder Videodateien.</p>':'')+
      '</div>'+dsSelBar(selN,selSize),
      function(b){
        dsBind(b);
        b.addEventListener('click',function(e){
          var p=e.target.closest('[data-dp]'), r=e.target.closest('[data-dk]'), a=e.target.closest('[data-ds]');
          if(p){ dsState.path=p.dataset.dp; dsState.items=null; dsFilesSheet(); return; }
          if(r){ var k=r.dataset.dk; if(dsState.sel[k]) delete dsState.sel[k]; else dsState.sel[k]=files.filter(function(f){ return f.path===k; })[0]; var sc=b.scrollTop; dsFilesSheet(); var nb=u.$('#sheetBody'); if(nb) nb.scrollTop=sc; return; }
          if(!a) return;
          if(a.dataset.ds==='all'){ files.forEach(function(f){ if(allOn) delete dsState.sel[f.path]; else dsState.sel[f.path]=f; }); dsFilesSheet(); }
          if(a.dataset.ds==='import'){ var pick=Object.keys(dsState.sel).map(function(k){ return dsState.sel[k]; }); dsState.sel={}; dsRun(pick, G.ds.getFile); }
          if(a.dataset.ds==='walk'){
            var folder=dsState.path; dsBusy('Ordner wird durchsucht …');
            G.ds.walk(folder,function(n,d){ var e2=document.querySelector('.sheet__body .empty b'); if(e2) e2.textContent='Ordner wird durchsucht … '+n+' Dateien in '+d+' Ordnern'; })
              .then(function(list){ if(!list.length){ u.toast('In diesem Ordner liegen keine Musik- oder Videodateien.',true); dsFilesSheet(); return; } dsRun(list, G.ds.getFile); })
              .catch(dsFail);
          }
        });
      });
  }
  function dsRun(list, getter){
    if(!list.length) return;
    u.closeSheet();
    if(S.view!=='music') go('music');
    G.library.importRemote(list.map(function(x){ return Object.assign({},x,{name:x.name,size:x.size}); }), getter).then(function(n){
      if(n&&S.view==='music'){ V.ui.musicTab='overview'; u.ls.set('musicTab','overview'); V.refresh(); }
    });
  }
  /* Adresse eines Titel-Servers (tools/nowplaying-worker.js) – für mehr Sender mit Songtitel */
  function proxySheet(){
    var cur=u.ls.get('npProxy','');
    u.sheet('Songtitel-Server',
      '<p>Optional. Ein kleiner Server liest bei Radiosendern den aktuellen Titel aus und gibt ihn an die App weiter. Ohne ihn zeigen nur Sender Titel an, die es dem Browser erlauben.</p>'+
      '<p style="font-size:13px;color:var(--tx-2)">Wie du ihn einrichtest, steht in der README unter „Songtitel-Server“. Die Adresse sieht so aus: https://name.deinkonto.workers.dev</p>'+
      '<label class="field">'+u.ic('link',18)+'<input id="npProxyIn" type="url" autocomplete="off" spellcheck="false" placeholder="https://…" value="'+u.esc(cur)+'"></label>'+
      '<div class="btn-row" style="justify-content:flex-end">'+(cur?'<button class="btn btn--danger" type="button" data-k="del">Entfernen</button>':'')+'<button class="btn btn--solid" type="button" data-k="save">Speichern</button></div>',
      function(b){ b.addEventListener('click',function(e){ var x=e.target.closest('[data-k]'); if(!x) return;
        if(x.dataset.k==='save'){
          var v=u.$('#npProxyIn').value.trim().replace(/\/+$/,'');
          if(v&&!/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)[^\s]*$/i.test(v)){ u.toast('Die Adresse muss mit https:// beginnen.',true); return; }
          if(v) u.ls.set('npProxy',v); else u.ls.del('npProxy');
          u.toast(v?'Adresse gespeichert':'Keine Adresse');
        } else { u.ls.del('npProxy'); u.toast('Adresse entfernt'); }
        u.closeSheet(); G.nowplaying.restart(); V.refresh(); }); });
  }
  function sleepSheet(){
    var opts=[15,30,45,60,90], cur=P.sleepLeft();
    u.sheet('Einschlaf-Timer',
      (cur?'<p>Noch '+cur+' Minuten.</p>':'<p>Nach Ablauf wird es leiser, dann endet die Wiedergabe.</p>')+
      '<div class="cards" style="grid-template-columns:repeat(3,minmax(0,1fr))">'+opts.map(function(m){ return '<button class="btn btn--ghost" type="button" data-min="'+m+'">'+m+' min</button>'; }).join('')+
      (cur?'<button class="btn btn--danger" type="button" data-min="0">Aus</button>':'')+'</div>',
      function(b){ b.addEventListener('click',function(e){ var x=e.target.closest('[data-min]'); if(!x) return; var m=+x.dataset.min; P.setSleep(m); S.set('sleepDefault',m||S.settings.sleepDefault); u.closeSheet(); u.toast(m?'Einschlaf-Timer: '+m+' Minuten':'Einschlaf-Timer aus'); if(S.view==='settings') V.refresh(); }); });
  }

  /* ---------- Menü zu einem Eintrag: langes Drücken, Rechtsklick oder „⋯“ ---------- */
  u.onLongPress(document,'[data-l][data-i]',itemMenu);
  function itemMenu(el){
    var r=V.lookup(el.dataset.l,el.dataset.i); if(!r||!r.item) return;
    var it=r.item, fav=S.isFav(it), h='';
    h+='<button class="act" type="button" data-x="play">'+u.ic('play',18)+'Abspielen</button>';
    if(P.cur && S.key(P.cur)!==S.key(it)) h+='<button class="act" type="button" data-x="nextUp">'+u.ic('queue',18)+'Als Nächstes spielen</button>';
    h+='<button class="act" type="button" data-x="fav">'+u.ic(fav?'starF':'star',18)+(fav?'Aus Favoriten entfernen':'Zu Favoriten')+'</button>';
    h+='<button class="act" type="button" data-x="toList">'+u.ic('listAdd',18)+'Zu Liste hinzufügen</button>';
    h+='<button class="act" type="button" data-x="shareSong">'+u.ic('share',18)+'Teilen</button>';
    var inList = el.dataset.l==='pl' && V.ui.listOpen && V.ui.listOpen!==G.lists.FAV_ID;
    if(inList){
      h+='<div class="btn-row"><button class="btn btn--ghost btn--sm" type="button" data-x="up">'+u.ic('up',16)+'Nach oben</button><button class="btn btn--ghost btn--sm" type="button" data-x="down">'+u.ic('down',16)+'Nach unten</button></div>';
      h+='<button class="act act--danger" type="button" data-x="unlist">'+u.ic('trash',18)+'Aus dieser Liste entfernen</button>';
    }
    if(it.kind==='yt') h+='<a class="act" href="'+(it.ytType==='list'?'https://www.youtube.com/playlist?list=':'https://www.youtube.com/watch?v=')+u.esc(it.ytId)+'" target="_blank" rel="noopener">'+u.ic('yt',18)+'Auf YouTube öffnen</a>';
    if(it.kind==='track') h+='<button class="act" type="button" data-x="edit">'+u.ic('edit',18)+'<span>Umbenennen<small>Titel, Künstler und Album ändern</small></span></button>';
    if(it.kind==='track') h+='<div class="act" style="cursor:default">'+u.ic('info',18)+'<span>'+u.esc(it.fileName||'')+'<small>'+[u.fmt(it.duration),u.bytes(it.size),(it.type||'').replace(/^(audio|video)\//,'').toUpperCase()].filter(function(x){return x&&x!=='–:––';}).join(' · ')+'</small></span></div>';
    if(it.kind==='track') h+='<button class="act act--danger" type="button" data-x="del">'+u.ic('trash',18)+'Aus der Bibliothek löschen</button>';
    if(it.kind==='yt') h+='<button class="act act--danger" type="button" data-x="delyt">'+u.ic('trash',18)+'Aus der Liste entfernen</button>';
    u.sheet(it.title,h,function(b){
      b.addEventListener('click',function(e){
        var x=e.target.closest('[data-x]'); if(!x) return; var k=x.dataset.x; u.closeSheet();
        if(k==='play') P.play(it,r.list);
        else if(k==='nextUp'){ P.queue.splice(P.index+1,0,it); u.toast('Kommt als Nächstes'); V.renderNP(); }
        else if(k==='fav') u.toast(S.toggleFav(it)?'Zu Favoriten hinzugefügt':'Aus Favoriten entfernt');
        else if(k==='toList') listPicker(it);
        else if(k==='shareSong') shareSong(it);
        else if(k==='edit') editTrackSheet(it);
        else if(k==='up'||k==='down'||k==='unlist'){
          var l=G.lists.get(V.ui.listOpen), ix=l?rawIndex(l,it):-1; if(ix<0) return;
          if(k==='unlist'){ G.lists.removeAt(l.id,ix); u.toast('Aus der Liste entfernt'); }
          else G.lists.move(l.id,ix,k==='up'?-1:1);
        }
        else if(k==='del') u.confirm('Löschen?','„'+it.title+'“ wird von diesem Gerät entfernt.','Löschen',function(){ if(P.cur&&P.cur.id===it.id) P.stop(); G.library.remove(it.id).then(function(){ u.toast('Gelöscht'); }); });
        else if(k==='delyt'){ if(P.cur&&P.cur.id===it.id) P.stop(); S.removeYT(it.id); u.toast('Entfernt'); }
      });
    });
  }

  /* Song umbenennen: Titel, Künstler, Album */
  function editTrackSheet(it){
    var f=function(id,icon,label,val){ return '<label class="edit-l" for="'+id+'">'+label+'</label><label class="field">'+u.ic(icon,18)+'<input id="'+id+'" type="text" maxlength="200" autocomplete="off" spellcheck="false" placeholder="'+label+'" value="'+u.esc(val||'')+'"></label>'; };
    u.sheet('Umbenennen',
      '<form id="editForm" style="display:flex;flex-direction:column;gap:6px">'+
      f('edTitle','music','Titel',it.title)+
      f('edArtist','edit','Künstler',it.artist)+
      (it.isVideo?'':f('edAlbum','album','Album',it.album))+
      '<p class="ds-note" style="margin-top:4px">Ändert nur die Anzeige in G04Musik. Die Datei selbst bleibt unverändert.</p>'+
      '<div class="btn-row" style="justify-content:flex-end;margin-top:6px"><button class="btn btn--ghost" type="button" data-c="0">Abbrechen</button><button class="btn btn--solid" type="submit">Speichern</button></div></form>',
      function(b){
        b.addEventListener('click',function(e){ if(e.target.closest('[data-c="0"]')) u.closeSheet(); });
        u.$('#editForm',b).addEventListener('submit',function(e){
          e.preventDefault();
          var t=u.$('#edTitle').value.trim(); if(!t){ u.$('#edTitle').focus(); return; }
          var ch={title:t,artist:u.$('#edArtist').value}; var al=u.$('#edAlbum'); if(al) ch.album=al.value;
          u.closeSheet();
          G.library.update(it.id,ch).then(function(ok){ if(ok){ u.toast('Gespeichert'); V.refresh(); V.renderNP(); } });
        });
      });
  }

  function showQueue(){
    var queue=P.queue.slice();
    if(!queue.length){u.toast('Die Warteschlange ist leer.'); return;}
    u.sheet('Warteschlange','<div class="queue-list">'+queue.map(function(it,i){return '<button class="queue-item'+(i===P.index?' is-current':'')+'" type="button" data-queue-index="'+i+'"><span class="num">'+(i+1)+'</span><span class="art" style="'+u.artStyle(it)+'">'+u.artText(it)+'</span><span class="queue-item__text"><b data-noi18n>'+u.esc(it.title)+'</b><small data-noi18n>'+u.esc(it.sub||'')+'</small></span>'+u.ic(i===P.index&&P.playing?'pause':'play',18)+'</button>';}).join('')+'</div>',function(body){
      body.addEventListener('click',function(e){var b=e.target.closest('[data-queue-index]');if(!b)return;var i=+b.dataset.queueIndex;if(queue[i]){P.play(queue[i],queue,i);u.closeSheet();}});
    });
  }

  /* ---------- Eingaben ---------- */
  var musicSearch=u.debounce(function(v){ V.ui.musicQuery=v; V.refresh(); },180);
  var radioSearch=u.debounce(function(v){ V.ui.radioQuery=v; V.ui.radioItems=null; V.refresh(); },450);
  document.addEventListener('input',function(e){
    var t=e.target;
    if(t.id==='musicSearch') musicSearch(t.value);
    else if(t.id==='radioSearch') radioSearch(t.value);
    else if(t.id==='volRange'||t.id==='volRange2'||t.id==='dockVolume') P.setVolume(t.value/100);
  });
  document.addEventListener('change',function(e){
    if(e.target.id==='musicSort'){ V.ui.musicSort=e.target.value; u.ls.set('musicSort',e.target.value); V.refresh(); }
    if(e.target.id==='radioCountry'){ S.radioCountry=e.target.value; S.save('radioCountry'); V.ui.radioItems=null; V.refresh(); }
  });
  /* ---------- Feedback (wie G04Fit, über formsubmit.co) ---------- */
  var FEEDBACK_ZIEL='https://formsubmit.co/ajax/fodorpaul@web.de';
  function sendFeedback(form){
    var status=u.$('#fbStatus'), btn=u.$('#fbSend');
    function say(t,k){ status.textContent=t; status.className='fb__status'+(k?' fb__status--'+k:''); }
    if(form.elements._honey.value) return;
    var text=form.elements.message.value.trim(), email=form.elements._replyto.value.trim();
    if(!text){ say('Bitte schreibe zuerst eine Nachricht.','err'); form.elements.message.focus(); return; }
    if(email&&!form.elements._replyto.checkValidity()){ say('Bitte gib eine gültige E-Mail-Adresse an.','err'); return; }
    if(navigator.onLine===false){ say('Keine Internetverbindung. Bitte versuche es später noch einmal.','err'); return; }
    btn.disabled=true; say('Wird gesendet …');
    fetch(FEEDBACK_ZIEL,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({message:text,_replyto:email,_subject:'G04Musik — Feedback',_template:'table',App:'G04Musik '+G.VERSION,Sprache:G.lang,Geraet:navigator.userAgent})
    }).then(function(res){
      return res.json().catch(function(){ return null; }).then(function(data){
        var refused=!data||data.success===false||data.success==='false';
        if(!res.ok||refused) throw new Error('status '+res.status);
      });
    }).then(function(){ say('Danke! Deine Nachricht ist unterwegs.','ok'); form.reset(); })
      .catch(function(){ say('Senden hat nicht geklappt. Bitte versuche es noch einmal oder schreibe an fodorpaul@web.de.','err'); })
      .then(function(){ btn.disabled=false; });
  }
  document.addEventListener('submit',function(e){
    if(e.target.id==='fbForm'){ e.preventDefault(); sendFeedback(e.target); return; }
    if(e.target.id!=='ytForm') return;
    e.preventDefault();
    var inp=u.$('#ytInput'), val=inp.value.trim(), p=G.yt.parse(val);
    if(!val) return;
    /* Nur echte Links (mit / oder .) merken, alles andere ist ein Suchbegriff */
    if(!p || !/[\/.]/.test(val)){ ytSearch(val); inp.blur(); return; }
    var tmp=G.yt.toItem(p);
    if(S.isFav(tmp)){ u.toast('Ist schon in deinen Favoriten'); inp.value=''; return; }
    S.addYT(tmp); inp.value=''; u.toast('Zu Favoriten hinzugefügt');
    V.ui.ytTab='favs'; u.ls.set('ytTab','favs'); V.refresh();
    G.yt.meta(p).then(function(m){
      if(!m.title) return;
      var full=G.yt.toItem(p,m);
      S.updateYT(full.id,{title:full.title,sub:full.sub,art:full.art});
    });
  });
  function ytSearch(q){
    var ui=V.ui; ui.ytQuery=q; ui.ytBusy=true; ui.ytErr=''; ui.ytResults=null; V.refresh();
    G.yt.search(q).then(function(list){ if(ui.ytQuery!==q) return; ui.ytBusy=false; ui.ytResults=list; V.refresh(); })
      .catch(function(){ if(ui.ytQuery!==q) return; ui.ytBusy=false; ui.ytErr='Die freien Suchserver antworten gerade nicht. Du kannst direkt auf YouTube suchen und den Link hier einfügen – oder in den Einstellungen einen eigenen Suchschlüssel hinterlegen.'; V.refresh(); });
  }
  u.$('#pickList').addEventListener('change',function(e){
    var f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f) return;
    var fr=new FileReader();
    fr.onload=function(){
      try{
        var r=G.lists.importText(String(fr.result),f.name);
        var msg=[]; if(r.lists) msg.push(r.lists+(r.lists===1?' Liste':' Listen')); if(r.favs) msg.push(r.favs+' Favoriten');
        u.toast((msg.length?msg.join(' und ')+' importiert':'Nichts Neues gefunden')+(r.missing?' · '+r.missing+' Songs fehlen auf diesem Gerät':''));
        V.ui.listOpen=null; V.ui.musicTab='lists'; if(S.view!=='music') go('music'); else V.refresh();
      }catch(err){ u.toast(err.message||'Die Datei ließ sich nicht lesen.',true); }
    };
    fr.onerror=function(){ u.toast('Die Datei ließ sich nicht lesen.',true); };
    fr.readAsText(f);
  });
  ['pickFiles','pickFolder'].forEach(function(id){
    u.$('#'+id).addEventListener('change',function(e){
      var files=e.target.files; if(!files||!files.length) return;
      var wasEmpty=!G.library.tracks.length;
      G.library.importFiles(files).then(function(n){
        e.target.value='';
        if(n&&wasEmpty&&S.view==='music'){ V.ui.musicTab=G.library.songs().length?'songs':'videos'; V.refresh(); }
      });
    });
  });

  /* ---------- Spulen ---------- */
  var seekBar=null;
  function seekFrac(e){ var r=seekBar.getBoundingClientRect(); return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); }
  document.addEventListener('pointerdown',function(e){
    var b=e.target.closest('.js-seek'); if(!b||b.classList.contains('is-live')) return;
    seekBar=b; V.seeking=true; b.setPointerCapture&&b.setPointerCapture(e.pointerId);
    b.querySelector('.js-bar').style.width=seekFrac(e)*100+'%';
  });
  document.addEventListener('pointermove',function(e){ if(seekBar) seekBar.querySelector('.js-bar').style.width=seekFrac(e)*100+'%'; });
  document.addEventListener('pointerup',function(e){ if(!seekBar) return; P.seekTo(seekFrac(e)); seekBar=null; setTimeout(function(){ V.seeking=false; },150); });
  document.addEventListener('keydown',function(e){
    var b=e.target.closest&&e.target.closest('.js-seek');
    if(b&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){ e.preventDefault(); var d=P.duration(); if(d) P.seekTo(Math.max(0,Math.min(1,(P.time()+(e.key==='ArrowRight'?10:-10))/d))); }
  });

  /* ---------- Bühne: Vollbild, Bild-in-Bild, Wiederholen ---------- */
  u.$('#stageFull').addEventListener('click',function(){
    var st=u.$('#stage'), m=u.$('#media');
    if(document.fullscreenElement||document.webkitFullscreenElement){ (document.exitFullscreen||document.webkitExitFullscreen).call(document); return; }
    if(st.requestFullscreen) st.requestFullscreen().catch(function(){});
    else if(st.webkitRequestFullscreen) st.webkitRequestFullscreen();
    else if(m.webkitEnterFullscreen&&!m.hidden) m.webkitEnterFullscreen(); /* iPhone */
  });
  u.$('#stagePip').addEventListener('click',function(){ G.pip.toggle(); });
  u.$('#stageMute').addEventListener('click',function(){ P.toggleMute(); u.toast(P.muted?'Ton aus':'Ton an'); });
  u.$('#stageRetry').addEventListener('click',function(){ P.toggle(); });
  /* Tippen auf das Abspielfenster: Pause / weiter */
  u.$('#stage').addEventListener('click',function(e){
    var st=u.$('#stage'); if(e.target.closest('button,a,iframe')) return;
    if(!P.cur||P.error||P.cur.kind==='yt') return;
    if(st.classList.contains('has-video')){ st.classList.add('show-tools'); clearTimeout(st._t); st._t=setTimeout(function(){ st.classList.remove('show-tools'); },3000); }
    var wasPlaying=P.playing;
    P.toggle();
    if(!wasPlaying){ st.classList.remove('flash-play'); void st.offsetWidth; st.classList.add('flash-play'); }
  });
  u.$('#liveChip').addEventListener('click',function(){ act('toStage'); });
  u.$('#sideNow').addEventListener('click',function(){ if(P.cur) act('toStage'); });

  /* Aufklappbare Gruppen merken, ob sie offen sind */
  document.addEventListener('toggle',function(e){ var t=e.target; if(!t||!t.matches) return; if(t.id==='instFold') u.ls.set('instOpen',t.open); else if(t.dataset&&t.dataset.fold) u.ls.set('fold.'+t.dataset.fold,t.open); },true);

  /* ---------- Blatt ---------- */
  u.$('#sheetClose').addEventListener('click',u.closeSheet);
  u.$('#scrim').addEventListener('click',u.closeSheet);

  /* ---------- Tastatur (Desktop) ---------- */
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&!u.$('#sheet').hidden){ u.closeSheet(); return; }
    var tag=(e.target.tagName||'').toLowerCase();
    if(tag==='input'||tag==='textarea'||e.target.isContentEditable||e.ctrlKey||e.metaKey||e.altKey) return;
    if(e.key===' '&&!e.target.closest('button')){ e.preventDefault(); P.toggle(); }
    else if(e.key==='n'||e.key==='N') P.next();
    else if(e.key==='p'||e.key==='P') P.prev();
    else if(e.key==='f'||e.key==='F') u.$('#stageFull').click();
    else if(e.key==='m'||e.key==='M'){ P.toggleMute(); u.toast(P.muted?'Ton aus':'Ton an'); }
  });

  /* ---------- Installieren ---------- */
  /* Der Browser meldet, wenn direktes Installieren geht (Chrome, Edge, Android) */
  var deferred=null;
  window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); deferred=e; if(S.view==='settings') V.refresh(); });
  window.addEventListener('appinstalled',function(){ deferred=null; u.toast('G04Musik ist installiert'); if(S.view==='settings') V.refresh(); });
  G.app={ canInstall:function(){ return !!deferred; }, install:install };
  function install(){
    if(deferred){ deferred.prompt(); deferred.userChoice.then(function(c){ deferred=null; if(c&&c.outcome==='accepted') u.toast('Wird installiert …'); if(S.view==='settings') V.refresh(); }); return; }
    var ios=P.IOS, android=/Android/i.test(navigator.userAgent);
    u.sheet('Als App installieren', ios
      ? '<ol class="inst-steps"><li>Diese Seite in <b>Safari</b> öffnen.</li><li>Unten auf <b>Teilen</b> '+u.ic('upload',16)+' tippen.</li><li><b>„Zum Home-Bildschirm“</b> wählen und <b>Hinzufügen</b>.</li></ol>'
      : android
      ? '<ol class="inst-steps"><li>Diese Seite in <b>Chrome</b> öffnen.</li><li>Oben rechts das Menü <b>⋮</b> öffnen.</li><li><b>„App installieren“</b> bzw. <b>„Zum Startbildschirm hinzufügen“</b> wählen.</li></ol>'
      : '<ol class="inst-steps"><li>Diese Seite in <b>Chrome</b> oder <b>Edge</b> öffnen.</li><li>Rechts in der Adressleiste auf das Symbol <b>Installieren</b> klicken (oder Menü → „App installieren“).</li><li>G04Musik startet danach wie ein eigenes Programm.</li></ol>');
  }

  /* ---------- Fenstergröße: Navigation passt Beschriftung an ---------- */
  var wasPhone=window.innerWidth<768;
  window.addEventListener('resize',u.debounce(function(){
    var ph=window.innerWidth<768; V.renderNav();
    if(ph!==wasPhone){ wasPhone=ph; V.refresh(); updateDock(); }
  },150));

  /* ---------- Offline ---------- */
  if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    window.addEventListener('load',function(){ navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(r){ r.update().catch(function(){}); }).catch(function(){}); });
  }

  /* ---------- Höhe der Kopfzeile: darunter klebt das Abspielfenster ---------- */
  function setTopH(){ document.documentElement.style.setProperty('--topbar-h', u.$('.topbar').offsetHeight+'px'); }
  window.addEventListener('resize',u.debounce(setTopH,100)); setTopH();

  /* ---------- Kein Zoom (iOS ignoriert user-scalable=no) ---------- */
  ['gesturestart','gesturechange','gestureend'].forEach(function(n){ document.addEventListener(n,function(e){ e.preventDefault(); },{passive:false}); });
  document.addEventListener('touchmove',function(e){ if(e.touches&&e.touches.length>1) e.preventDefault(); },{passive:false});
  /* Doppeltippen-Zoom verhindert touch-action:manipulation (theme.css) – schnelles Tippen auf Knöpfe bleibt möglich */

  /* ---------- Hell / Dunkel ---------- */
  function setTheme(t){
    var light=t==='light';
    if(light) document.documentElement.setAttribute('data-theme','light'); else document.documentElement.removeAttribute('data-theme');
    u.ls.set('theme',light?'light':'dark');
    var m=document.querySelector('meta[name=theme-color]'); if(m) m.setAttribute('content',light?'#F4F5F7':'#101114');
    V.renderTopBtns(); if(S.view==='settings') V.refresh();
  }
  if(document.documentElement.getAttribute('data-theme')==='light'){ var tm=document.querySelector('meta[name=theme-color]'); if(tm) tm.setAttribute('content','#F4F5F7'); }

  /* ---------- Los ---------- */
  var start=location.hash.slice(1)||S.view;
  go(start,true);
  setTimeout(V.revealActive,50);
  V.renderStage(); V.renderNP(); V.renderDock();
  G.library.load();
})();
