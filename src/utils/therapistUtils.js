function arrayFromListStaffs(list) {
  if (list == null) return null;
  if (Array.isArray(list.staffs)) return list.staffs;
  if (Array.isArray(list.therapists)) return list.therapists;
  return null;
}

function asArray(maybe) {
  if (maybe == null) return null;
  if (Array.isArray(maybe)) return maybe;
  if (typeof maybe === 'object') {
    const vals = Object.values(maybe);
    if (vals.length && vals.every((v) => v && typeof v === 'object')) return vals;
  }
  return null;
}

function isLikelyTherapistRow(x) {
  if (!x || typeof x !== 'object') return false;
  return (
    (x.therapist_id != null || x.id != null || x.staff_id != null) &&
    (x.first_name || x.last_name || x.name || x.therapist_name || x.full_name || x.alias)
  );
}

function deepExtractTherapists(body) {
  let best = [];
  const visit = (node, depth) => {
    if (depth > 16 || node == null) return;
    if (Array.isArray(node)) {
      if (node.length && typeof node[0] === 'object' && isLikelyTherapistRow(node[0])) {
        const rows = node.filter(isLikelyTherapistRow);
        if (rows.length > best.length) best = rows;
      }
      node.forEach((ch) => visit(ch, depth + 1));
      return;
    }
    if (typeof node === 'object') {
      Object.values(node).forEach((ch) => visit(ch, depth + 1));
    }
  };
  visit(body, 0);
  return best;
}

export function extractTherapistsFromResponse(body) {
  if (body == null) return [];
  if (Array.isArray(body)) return body;

  const nested = body.data?.data;
  if (nested?.list) {
    const fromStaffs = arrayFromListStaffs(nested.list);
    if (fromStaffs) return fromStaffs;
    const listArr = asArray(nested.list);
    if (listArr && listArr.length && isLikelyTherapistRow(listArr[0])) return listArr;
  }

  const d = body.data;
  if (Array.isArray(d)) return d;
  if (d && Array.isArray(d.therapists)) return d.therapists;
  if (d && d.list) {
    const fromList = arrayFromListStaffs(d.list);
    if (fromList) return fromList;
    const listArr = asArray(d.list);
    if (Array.isArray(d.list)) return d.list;
    if (listArr) return listArr;
  }
  if (d && d.data && d.data.list) {
    const fromStaffs = arrayFromListStaffs(d.data.list);
    if (fromStaffs) return fromStaffs;
  }
  if (d && d.data && Array.isArray(d.data.therapists)) return d.data.therapists;
  if (d && d.data && Array.isArray(d.data.list)) return d.data.list;
  if (Array.isArray(body.therapists)) return body.therapists;

  const tryArrays = [
    asArray(body?.list),
    asArray(d?.list),
    asArray(d?.therapists),
    asArray(d?.staffs),
    asArray(body?.data?.list),
    asArray(body?.data?.therapists),
  ].filter(Boolean);

  for (const raw of tryArrays) {
    if (!Array.isArray(raw) || !raw.length) continue;
    if (isLikelyTherapistRow(raw[0])) return raw.filter(isLikelyTherapistRow);
  }

  const deep = deepExtractTherapists(body);
  return deep;
}

export function normalizeGender(raw) {
  if (raw === null || raw === undefined || raw === '') return 'male';
  if (typeof raw === 'number') {
    if (raw === 2) return 'female';
    if (raw === 1) return 'male';
  }
  const s = String(raw).toLowerCase().trim();
  if (s === 'female' || s === 'f' || s === '2' || s === 'woman' || s === 'girl') return 'female';
  if (s === 'male' || s === 'm' || s === '1' || s === 'man' || s === 'boy') return 'male';
  return 'male';
}

export function mapTherapistForCalendar(t, index) {
  const combined =
    [t.first_name, t.last_name].filter(Boolean).join(' ').trim() ||
    [t.name, t.lastname].filter((x) => String(x || '').trim()).join(' ').trim();
  const name =
    combined ||
    String(t.alias || '').trim() ||
    String(t.name || '').trim() ||
    String(t.full_name || '').trim() ||
    String(t.display_name || '').trim() ||
    String(t.therapist_name || '').trim() ||
    String(t.username || '').trim() ||
    String(t.nickname || '').trim() ||
    `Therapist ${t.therapist_id ?? t.id}`;
  const gender = normalizeGender(t.gender ?? t.gender_id ?? t.sex);
  const id = t.therapist_id ?? t.id;
  const pagerRaw = t.pager_number;
  const pagerNum = Number(String(pagerRaw ?? '').replace(/\D/g, '') || NaN);
  const idNum = Number(id);
  const displayNumber = Number.isFinite(pagerNum) && pagerNum > 0
    ? pagerNum % 1000
    : Number.isFinite(idNum)
      ? idNum % 1000
      : (index + 1) % 100;
  return {
    id,
    name,
    gender,
    genderLabel: gender === 'female' ? 'Female' : 'Male',
    displayNumber,
  };
}
