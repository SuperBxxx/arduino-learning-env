/* 小工具：把 {{key}} 换成当前参数值 */
window.subst = function (str, vars) {
  if (str == null) return '';
  if (!vars) return String(str);
  return String(str).replace(/\{\{(\w+)\}\}/g, function (m, k) {
    return vars[k] != null ? vars[k] : m;
  });
};
