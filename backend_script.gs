
/**
 * PRINTLOG BACKEND v10.0 - SISTEMA INTEGRAL D'INCIDÈNCIES
 * Motor de Auto-Escalación (48h) + Cálculos KPI Corregidos
 */

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var response = { status: "error", message: "Acció no reconeguda" };
  
  try {
    var data = JSON.parse(e.postData.contents);
    var action = data.action;

    switch(action) {
      case "login": response = handleLogin(ss, data); break;
      case "register": response = handleRegister(ss, data); break;
      case "list_incidents": response = handleListIncidents(ss, data); break;
      case "get_users_list": response = handleGetUsersList(ss); break;
      case "get_incident_logs": response = handleGetIncidentLogs(ss, data); break;
      case "create_incident": response = handleCreateIncident(ss, data); break;
      case "mark_mail_sent": response = handleMarkMailSent(ss, data); break;
      case "finalize_incident": response = handleFinalizeIncident(ss, data); break;
      case "get_kpi_report": response = handleGetKpiReport(ss, data); break;
      case "update_incident_comment": response = handleUpdateComment(ss, data); break;
      default: response = { status: "error", message: "Acció no suportada: " + action };
    }
  } catch (err) {
    response = { status: "error", message: err.toString() };
  }

  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function handleLogin(ss, data) {
  var sheet = ss.getSheetByName("Entrada");
  if (!sheet) throw new Error("Full 'Entrada' no trobat");
  var values = sheet.getDataRange().getValues();
  var inputEmail = (data.email || "").toString().toLowerCase().trim();
  var inputPass = (data.password || "").toString().trim();
  for (var i = 1; i < values.length; i++) {
    var dbEmail = (values[i][2] || "").toString().toLowerCase().trim();
    var dbPass = (values[i][3] || "").toString().trim();
    if (dbEmail === inputEmail && dbPass === inputPass) {
      return { status: "success", user: { nombre: values[i][0], apellido: values[i][1], email: values[i][2], rol: values[i][4] } };
    }
  }
  throw new Error("Credencials incorrectes");
}

function handleListIncidents(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  if (!sheet) return { status: "success", incidents: [] };
  
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return { status: "success", incidents: [] };
  
  var headers = values[0];
  var incidents = [];
  var now = new Date();
  var limitMs = 48 * 60 * 60 * 1000; 
  
  var userRole = (data.user && data.user.role) ? data.user.role : 'AGENTE';
  var userEmail = (data.user && data.user.email) ? data.user.email.toLowerCase() : '';

  for (var i = 1; i < values.length; i++) {
    if (!values[i][0]) continue;
    
    var id = values[i][0];
    var estadoOriginal = values[i][5];
    var creadoEn = new Date(values[i][6]);
    
    if ((estadoOriginal === 'PENDIENTE' || estadoOriginal === 'GESTIONADO') && (now - creadoEn > limitMs)) {
      var nuevoEstado = 'REVISAR_URGENTE';
      sheet.getRange(i + 1, 6).setValue(nuevoEstado);
      sheet.getRange(i + 1, 12).setValue(now.toISOString());
      
      logEvent(ss, id, "AUTO_ESCALACION", estadoOriginal, nuevoEstado, "SISTEMA", "Motor Unifarco", "Escalació automàtica per temps superat (>48h)", "S'ha detectat que la incidència porta massa temps oberta.");
      
      values[i][5] = nuevoEstado;
      values[i][11] = now.toISOString();
    }

    var obj = {};
    headers.forEach(function(header, index) { 
      obj[header] = values[i][index]; 
    });
    
    if (userRole === 'RESPONSABLE' || (obj.asignado_a_email && obj.asignado_a_email.toLowerCase() === userEmail)) {
      incidents.push(obj);
    }
  }
  return { status: "success", incidents: incidents };
}

function handleUpdateComment(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var values = sheet.getDataRange().getValues();
  var targetId = data.id.toString().trim();
  
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === targetId) {
      sheet.getRange(i + 1, 15).setValue(data.comentario);
      sheet.getRange(i + 1, 12).setValue(new Date().toISOString()); 
      
      logEvent(ss, targetId, "UPDATE_COMMENT", null, null, data.user.email, data.user.nombre_completo, "Comentari de gestió actualitzat", data.comentario);
      return { status: "success" };
    }
  }
  throw new Error("Incidència no trobada");
}

function handleCreateIncident(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var id = "INC-" + Math.floor(Math.random() * 90000 + 10000);
  var now = new Date().toISOString();
  sheet.appendRow([id, data.numero_pedido, data.numero_seguimiento, data.ces_digits, data.descripcion, "PENDIENTE", now, data.user.email, data.user.nombre_completo, data.asignado_email, data.asignado_nombre, now, "", "", ""]);
  logEvent(ss, id, "CREACION", null, "PENDIENTE", data.user.email, data.user.nombre_completo, "Registre inicial", data.descripcion);
  return { status: "success", id: id };
}

function handleMarkMailSent(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var values = sheet.getDataRange().getValues();
  var targetId = data.id.toString().trim();
  var now = new Date().toISOString();
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === targetId) {
      var oldStatus = values[i][5];
      sheet.getRange(i + 1, 6).setValue("GESTIONADO");
      sheet.getRange(i + 1, 12).setValue(now);
      logEvent(ss, targetId, "CAMBIO_ESTADO", oldStatus, "GESTIONADO", data.user.email, data.user.nombre_completo, "Email enviat al transportista");
      return { status: "success" };
    }
  }
  throw new Error("Incidència no trobada");
}

function handleFinalizeIncident(ss, data) {
  var sheet = ss.getSheetByName("Incidencias");
  var values = sheet.getDataRange().getValues();
  var targetId = data.id.toString().trim();
  var now = new Date().toISOString();
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][0].toString().trim() === targetId) {
      var oldStatus = values[i][5];
      var newStatus = (data.motivo === "BULTO_PERDIDO") ? "FINALIZADO_PERDIDA" : "FINALIZADO";
      sheet.getRange(i + 1, 6).setValue(newStatus);
      sheet.getRange(i + 1, 12).setValue(now);
      sheet.getRange(i + 1, 13).setValue(data.motivo);
      sheet.getRange(i + 1, 14).setValue(data.nota);
      logEvent(ss, targetId, "FINALIZACION", oldStatus, newStatus, data.user.email, data.user.nombre_completo, "Resolució: " + data.motivo, data.nota);
      return { status: "success" };
    }
  }
  throw new Error("Incidència no trobada");
}

function handleGetUsersList(ss) {
  var sheet = ss.getSheetByName("Entrada");
  if (!sheet) return { status: "error", message: "Full 'Entrada' no trobat" };
  var values = sheet.getDataRange().getValues();
  var users = [];
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  for (var i = 1; i < values.length; i++) {
    var email = String(values[i][2] || "").trim().toLowerCase();
    var nombreCompleto = String(values[i][5] || "").trim();
    if (emailRegex.test(email) && nombreCompleto.length > 2) {
      users.push({ email: email, nombre_completo: nombreCompleto, rol: values[i][4] });
    }
  }
  return { status: "success", users: users };
}

function handleGetIncidentLogs(ss, data) {
  var sheet = ss.getSheetByName("Incidencias_Log");
  if (!sheet) return { status: "success", logs: [] };
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var logs = [];
  for (var i = values.length - 1; i >= 1; i--) {
    if (values[i][1].toString().trim() === data.id.toString().trim()) {
      var obj = {};
      headers.forEach(function(h, idx) { obj[h] = values[i][idx]; });
      logs.push(obj);
      if (logs.length > 50) break;
    }
  }
  return { status: "success", logs: logs };
}

function logEvent(ss, incId, evento, de, a, userEmail, userNombre, detalle, comentario) {
  var sheet = ss.getSheetByName("Incidencias_Log");
  if (!sheet) return;
  sheet.appendRow(["LOG-"+Math.random().toString(36).substr(2,5).toUpperCase(), incId, evento, de, a, userEmail, userNombre, new Date().toISOString(), detalle, comentario || ""]);
}

function handleGetKpiReport(ss, data) {
  var targetMonth = parseInt(data.month);
  var targetYear = parseInt(data.year);
  var sheetInc = ss.getSheetByName("Incidencias");
  var sheetLog = ss.getSheetByName("Incidencias_Log");
  
  if (!sheetInc) throw new Error("Full 'Incidencias' no trobat");
  
  var rawInc = sheetInc.getDataRange().getValues();
  var rawLog = sheetLog ? sheetLog.getDataRange().getValues() : [];
  
  var summary = { created: 0, finished: 0, active: 0, lostCount: 0, totalMttr: 0, finishedWithTime: 0, under48h: 0 };
  var agentMap = {};
  var trends = {};
  var statusDist = {};
  
  var daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
  for(var d=1; d<=daysInMonth; d++) trends[d] = {day: d, created: 0, finished: 0};
  
  var isMatchDate = function(dStr) {
    if (!dStr) return false;
    var d = new Date(dStr);
    return d.getMonth() === (targetMonth - 1) && d.getFullYear() === targetYear;
  };

  for (var i = 1; i < rawInc.length; i++) {
    var row = rawInc[i];
    if (!row[0]) continue;
    
    var incId = row[0];
    var estado = String(row[5] || "").toUpperCase();
    var creadoEn = row[6];
    var agentEmail = row[9];
    
    // Conteo global de estados
    statusDist[estado] = (statusDist[estado] || 0) + 1;
    if (estado.indexOf('FINALIZADO') === -1) summary.active++;
    
    // Filtro por mes seleccionado
    if (isMatchDate(creadoEn)) {
      summary.created++;
      var day = new Date(creadoEn).getDate();
      if (trends[day]) trends[day].created++;
    }

    // Inicializar agente si no existe
    if (agentEmail) {
      if (!agentMap[agentEmail]) {
        agentMap[agentEmail] = { 
          name: row[10], 
          email: agentEmail, 
          active: 0, created: 0, finished: 0, 
          totalMttr: 0, under48h: 0, urgents: 0, lost: 0 
        };
      }
      if (estado.indexOf('FINALIZADO') === -1) agentMap[agentEmail].active++;
      if (isMatchDate(creadoEn)) agentMap[agentEmail].created++;
      if (estado === 'REVISAR_URGENTE') agentMap[agentEmail].urgents++;
    }

    // Análisis de incidencias finalizadas para MTTR y Pèrdues
    if (estado.indexOf('FINALIZADO') !== -1) {
      var finishDate = null;
      // Buscar el log de finalización para la fecha real
      for (var j = rawLog.length - 1; j >= 1; j--) {
        if (rawLog[j][1] === incId && rawLog[j][4] && rawLog[j][4].indexOf('FINALIZADO') !== -1) {
          finishDate = new Date(rawLog[j][7]);
          break;
        }
      }
      
      // Si no hay log, usamos la fecha de última actualización como fallback
      if (!finishDate) finishDate = new Date(row[11]);

      if (isMatchDate(finishDate)) {
        summary.finished++;
        if (estado === 'FINALIZADO_PERDIDA') {
          summary.lostCount++;
          if (agentMap[agentEmail]) agentMap[agentEmail].lost++;
        }

        var mttrHours = (finishDate - new Date(creadoEn)) / (1000 * 60 * 60);
        summary.totalMttr += mttrHours;
        summary.finishedWithTime++;
        
        var isUnder48 = mttrHours <= 48;
        if (isUnder48) summary.under48h++;

        if (agentMap[agentEmail]) {
          agentMap[agentEmail].finished++;
          agentMap[agentEmail].totalMttr += mttrHours;
          if (isUnder48) agentMap[agentEmail].under48h++;
        }
        
        var dayFin = finishDate.getDate();
        if (trends[dayFin]) trends[dayFin].finished++;
      }
    }
  }

  // CALCULOS FINALES DE RATIOS (CORRECCIÓN DE LOS 0.0)
  summary.mttr = summary.finishedWithTime > 0 ? summary.totalMttr / summary.finishedWithTime : 0;
  summary.lostPercent = summary.finished > 0 ? (summary.lostCount / summary.finished) * 100 : 0;
  summary.percentUnder48h = summary.finished > 0 ? (summary.under48h / summary.finished) * 100 : 0;

  // Cálculos finales para cada agente
  var agentRanking = Object.values(agentMap).map(function(agent) {
    var mttr = agent.finished > 0 ? agent.totalMttr / agent.finished : 0;
    var pct48 = agent.finished > 0 ? (agent.under48h / agent.finished) * 100 : 0;
    // Reemplazamos los acumuladores por los promedios calculados
    agent.mttr = mttr;
    agent.under48h = pct48;
    return agent;
  });

  return { 
    status: "success", 
    data: { 
      summary: summary, 
      trends: Object.values(trends), 
      agentRanking: agentRanking, 
      statusDistribution: statusDist 
    } 
  };
}
