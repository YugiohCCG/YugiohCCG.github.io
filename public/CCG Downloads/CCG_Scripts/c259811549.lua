--An Axolittle Scoop
local s,id=GetID()
local PROMPTS=133811549
local AXOLITTLE={259275617,259266436,259052562,259577256,259226302,259649995,259473393}
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetCategory(CATEGORY_REMOVE|CATEGORY_ATKCHANGE)
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetProperty(EFFECT_FLAG_CARD_TARGET)
 activate:SetCountLimit(1,id)
 activate:SetTarget(s.remove_target)
 activate:SetOperation(s.remove_operation)
 c:RegisterEffect(activate)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,2))
 recover:SetType(EFFECT_TYPE_IGNITION)
 recover:SetRange(LOCATION_GRAVE)
 recover:SetCountLimit(1,id+1)
 recover:SetCost(aux.bfgcost)
 recover:SetTarget(s.set_target)
 recover:SetOperation(s.set_operation)
 c:RegisterEffect(recover)
 if not s.tracker then
  s.tracker=true
  local tracker=Effect.CreateEffect(c)
  tracker:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS)
  tracker:SetCode(EVENT_TO_HAND)
  tracker:SetOperation(s.track_returns)
  Duel.RegisterEffect(tracker,0)
 end
end
function s.returned(c,p)
 return c:IsPreviousLocation(LOCATION_ONFIELD) and c:IsPreviousControler(p)
  and c:IsLocation(LOCATION_HAND) and c:GetControler()==p
end
function s.track_returns(e,tp,eg)
 for p=0,1 do
  for i=1,eg:FilterCount(s.returned,nil,p) do
   Duel.RegisterFlagEffect(p,id,RESET_PHASE|PHASE_END,0,1)
  end
 end
end
function s.removable(c)
 return c:IsType(TYPE_MONSTER) and c:IsAbleToRemove()
end
function s.remove_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 local loc=LOCATION_GRAVE
 if Duel.GetFlagEffect(tp,id)>=2 then loc=loc|LOCATION_MZONE end
 local filter=aux.NecroValleyFilter(s.removable)
 if chkc then return chkc:IsLocation(loc) and filter(chkc) end
 if chk==0 then return Duel.IsExistingTarget(filter,tp,loc,loc,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_REMOVE)
 local g=Duel.SelectTarget(tp,filter,tp,loc,loc,1,1,nil)
 Duel.SetOperationInfo(0,CATEGORY_REMOVE,g,1,0,0)
end
function s.atk_recipient(c)
 return c:IsFaceup() and c:IsType(TYPE_MONSTER) and c:IsCode(table.unpack(AXOLITTLE))
end
function s.remove_operation(e,tp)
 local tc=Duel.GetFirstTarget()
 if not tc or not tc:IsRelateToEffect(e) or not aux.NecroValleyFilter(s.removable)(tc) then return end
 local atk=tc:GetTextAttack()
 if Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==0 or not tc:IsLocation(LOCATION_REMOVED) then return end
 if atk<=0 or not Duel.IsExistingMatchingCard(s.atk_recipient,tp,LOCATION_MZONE,0,1,nil)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,1)) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
 local recipient=Duel.SelectMatchingCard(tp,s.atk_recipient,tp,LOCATION_MZONE,0,1,1,nil):GetFirst()
 if not recipient then return end
 local boost=Effect.CreateEffect(e:GetHandler())
 boost:SetType(EFFECT_TYPE_SINGLE)
 boost:SetCode(EFFECT_UPDATE_ATTACK)
 boost:SetValue(atk)
 boost:SetReset(RESET_EVENT|RESETS_STANDARD)
 recipient:RegisterEffect(boost)
end
function s.settable(c)
 return c:IsCode(table.unpack(AXOLITTLE)) and c:IsType(TYPE_SPELL)
  and (c:IsLocation(LOCATION_GRAVE) or c:IsFaceup()) and c:IsSSetable()
end
function s.set_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then
  return Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.settable),tp,LOCATION_GRAVE|LOCATION_REMOVED,0,1,nil)
 end
end
function s.set_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local spell=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.settable),tp,LOCATION_GRAVE|LOCATION_REMOVED,0,1,1,nil):GetFirst()
 if spell then Duel.SSet(tp,spell) end
end
