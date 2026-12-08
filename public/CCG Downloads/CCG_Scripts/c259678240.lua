--Azamina Igni Skenai
local s,id=GetID()
local PROMPTS=133678240
local AZAMINA=0x1bc
local SPOILS=0x19e
function s.initial_effect(c)
 c:EnableReviveLimit()
 aux.AddFusionProcFun2(c,aux.FilterBoolFunction(Card.IsRace,RACE_ILLUSION),aux.FilterBoolFunction(Card.IsAttribute,ATTRIBUTE_FIRE),true)
 local set=Effect.CreateEffect(c)
 set:SetDescription(aux.Stringid(PROMPTS,0))
 set:SetType(EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O)
 set:SetCode(EVENT_SPSUMMON_SUCCESS)
 set:SetProperty(EFFECT_FLAG_DELAY)
 set:SetCountLimit(1,id)
 set:SetTarget(s.set_target)
 set:SetOperation(s.set_operation)
 c:RegisterEffect(set)
 local send=Effect.CreateEffect(c)
 send:SetDescription(aux.Stringid(PROMPTS,1))
 send:SetCategory(CATEGORY_TOGRAVE|CATEGORY_SPECIAL_SUMMON)
 send:SetType(EFFECT_TYPE_QUICK_O)
 send:SetCode(EVENT_FREE_CHAIN)
 send:SetRange(LOCATION_MZONE)
 send:SetCountLimit(1,id+1)
 send:SetTarget(s.send_target)
 send:SetOperation(s.send_operation)
 c:RegisterEffect(send)
 local place=Effect.CreateEffect(c)
 place:SetDescription(aux.Stringid(PROMPTS,3))
 place:SetType(EFFECT_TYPE_SINGLE|EFFECT_TYPE_TRIGGER_O)
 place:SetCode(EVENT_TO_GRAVE)
 place:SetProperty(EFFECT_FLAG_DELAY)
 place:SetCountLimit(1,id+2)
 place:SetCondition(function(e) return e:GetHandler():IsPreviousLocation(LOCATION_ONFIELD) end)
 place:SetTarget(s.place_target)
 place:SetOperation(s.place_operation)
 c:RegisterEffect(place)
end
function s.settable(c)
 return c:IsType(TYPE_SPELL|TYPE_TRAP) and (c:IsSetCard(AZAMINA) or c:IsSetCard(SPOILS)) and c:IsSSetable()
end
function s.set_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.settable),tp,LOCATION_GRAVE,0,1,nil) end
end
function s.set_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local card=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.settable),tp,LOCATION_GRAVE,0,1,1,nil):GetFirst()
 if card then Duel.SSet(tp,card) end
end
function s.sendable(c)
 return c:IsType(TYPE_SPELL|TYPE_TRAP) and c:IsAbleToGrave()
end
function s.send_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(s.sendable,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,nil) end
 Duel.SetOperationInfo(0,CATEGORY_TOGRAVE,nil,1,PLAYER_ALL,LOCATION_ONFIELD)
end
function s.send_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
 local tc=Duel.SelectMatchingCard(tp,s.sendable,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,1,1,nil):GetFirst()
 if not tc or Duel.SendtoGrave(tc,REASON_EFFECT)==0 or not tc:IsLocation(LOCATION_GRAVE) then return end
 if not tc:IsOriginalType(TYPE_MONSTER) or Duel.GetLocationCount(tp,LOCATION_MZONE)<=0
  or not aux.NecroValleyFilter(Card.IsCanBeSpecialSummoned)(tc,e,0,tp,false,false)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,2)) then return end
 Duel.BreakEffect()
 Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP)
end
function s.place_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.GetLocationCount(tp,LOCATION_SZONE)>0 end
end
function s.place_operation(e,tp)
 local c=e:GetHandler()
 if not c:IsRelateToEffect(e) or Duel.GetLocationCount(tp,LOCATION_SZONE)<=0
  or not aux.NecroValleyFilter()(c) then return end
 if not Duel.MoveToField(c,tp,tp,LOCATION_SZONE,POS_FACEUP,true) then return end
 local spell=Effect.CreateEffect(c)
 spell:SetType(EFFECT_TYPE_SINGLE)
 spell:SetCode(EFFECT_CHANGE_TYPE)
 spell:SetValue(TYPE_SPELL|TYPE_CONTINUOUS)
 spell:SetReset(RESET_EVENT|RESETS_STANDARD)
 c:RegisterEffect(spell)
end
