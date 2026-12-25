--Incomplete Sinful Spoils - Ezli
local s,id=GetID()
local PROMPTS=133950225
local AZAMINA=0x1bc
local SPOILS=0x19e
local ORIGINS=LOCATION_HAND|LOCATION_DECK|LOCATION_ONFIELD
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetCategory(CATEGORY_TOGRAVE)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetCountLimit(1,id)
 activate:SetTarget(s.send_target)
 activate:SetOperation(s.send_operation)
 c:RegisterEffect(activate)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,1))
 recover:SetType(EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O)
 recover:SetCode(EVENT_TO_GRAVE)
 recover:SetProperty(EFFECT_FLAG_DELAY)
 recover:SetCountLimit(1,id+1)
 recover:SetCondition(function(e,tp,eg,ep,ev,re,r) return (r&REASON_EFFECT)~=0 end)
 recover:SetTarget(s.set_target)
 recover:SetOperation(s.set_operation)
 c:RegisterEffect(recover)
end
function s.searchable(c)
 return c:IsSetCard(SPOILS) and c:IsAbleToHand()
end
function s.controllable(c)
 return not c:IsType(TYPE_TOKEN) and c:IsControlerCanBeChanged()
end
function s.branch_availability(tp)
 return Duel.IsExistingMatchingCard(s.searchable,tp,LOCATION_DECK,0,1,nil),
  Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and Duel.IsExistingMatchingCard(s.controllable,tp,0,LOCATION_MZONE,1,nil)
end
function s.sendable(c,hand,field)
 if not c:IsSetCard(AZAMINA) or not c:IsAbleToGrave() then return false end
 return c:IsLocation(LOCATION_DECK) or (hand and c:IsLocation(LOCATION_HAND))
  or (field and c:IsOnField())
end
function s.send_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local hand,field=s.branch_availability(tp)
 if chk==0 then return Duel.IsExistingMatchingCard(s.sendable,tp,ORIGINS,0,1,e:GetHandler(),hand,field) end
 Duel.SetOperationInfo(0,CATEGORY_TOGRAVE,nil,1,tp,ORIGINS)
end
function s.send_operation(e,tp)
 local hand,field=s.branch_availability(tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
 local tc=Duel.SelectMatchingCard(tp,s.sendable,tp,ORIGINS,0,1,1,e:GetHandler(),hand,field):GetFirst()
 if not tc then return end
 local origin=tc:GetLocation()
 if Duel.SendtoGrave(tc,REASON_EFFECT)==0 or not tc:IsLocation(LOCATION_GRAVE) then return end
 Duel.BreakEffect()
 if origin==LOCATION_DECK then
  local lock=Effect.CreateEffect(e:GetHandler())
  lock:SetType(EFFECT_TYPE_FIELD)
  lock:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)
  lock:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
  lock:SetTargetRange(1,0)
  lock:SetTarget(function(e,c) return c:IsAttribute(ATTRIBUTE_LIGHT) and c:IsRace(RACE_SPELLCASTER) end)
  lock:SetReset(RESET_PHASE|PHASE_END)
  Duel.RegisterEffect(lock,tp)
 elseif origin==LOCATION_HAND then
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
  local g=Duel.SelectMatchingCard(tp,s.searchable,tp,LOCATION_DECK,0,1,1,nil)
  if #g>0 and Duel.SendtoHand(g,nil,REASON_EFFECT)>0 and g:GetFirst():IsLocation(LOCATION_HAND) then Duel.ConfirmCards(1-tp,g) end
 else
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONTROL)
  local target=Duel.SelectMatchingCard(tp,s.controllable,tp,0,LOCATION_MZONE,1,1,nil):GetFirst()
  if target then Duel.GetControl(target,tp) end
 end
end
function s.settable(c)
 return not c:IsCode(id) and c:IsSetCard(AZAMINA) and c:IsType(TYPE_SPELL|TYPE_TRAP) and c:IsSSetable()
end
function s.set_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.settable),tp,LOCATION_GRAVE,0,1,nil) end
end
function s.grant_permission(c,source)
 local code
 if c:IsType(TYPE_TRAP) then code=EFFECT_TRAP_ACT_IN_SET_TURN
 elseif c:IsType(TYPE_QUICKPLAY) then code=EFFECT_QP_ACT_IN_SET_TURN end
 if not code then return end
 local permission=Effect.CreateEffect(source)
 permission:SetDescription(aux.Stringid(PROMPTS,3))
 permission:SetType(EFFECT_TYPE_SINGLE)
 permission:SetCode(code)
 permission:SetProperty(EFFECT_FLAG_SET_AVAILABLE|EFFECT_FLAG_CLIENT_HINT)
 permission:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END)
 c:RegisterEffect(permission)
end
function s.set_operation(e,tp)
 local filter=aux.NecroValleyFilter(s.settable)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local first=Duel.SelectMatchingCard(tp,filter,tp,LOCATION_GRAVE,0,1,1,nil):GetFirst()
 if not first then return end
 local code=first:GetCode()
 local free=Duel.GetLocationCount(tp,LOCATION_SZONE)
 local pool=Duel.GetMatchingGroup(function(c)
  if c:IsCode(code) or not filter(c) then return false end
  if first:IsType(TYPE_FIELD) then return not c:IsType(TYPE_FIELD) end
  return c:IsType(TYPE_FIELD) or free>=2
 end,tp,LOCATION_GRAVE,0,nil)
 local group=Group.FromCards(first)
 if #pool>0 and Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,2)) then
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
  local second=pool:Select(tp,1,1,nil):GetFirst()
  if second then group:AddCard(second) end
 end
 if Duel.SSet(tp,group)==0 then return end
 for card in aux.Next(group) do
  if card:IsControler(tp) and card:IsLocation(LOCATION_SZONE|LOCATION_FZONE) and card:IsFacedown() then
   s.grant_permission(card,e:GetHandler())
  end
 end
end
